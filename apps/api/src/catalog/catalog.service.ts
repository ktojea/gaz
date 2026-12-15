import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { CatalogListQuery, SwipeQuery } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';
import { encodeCursor, decodeCursor } from '../common/cursor';
import { visibilityWhere, isCardAvailable } from './visibility';

/**
 * Каталог (SR-13/14/16/19/23), Фаза 5.
 *  - предикат исключений (ФТ-016) вынесен в ./visibility и переиспользуется фазами 6/7;
 *  - фильтры списка комбинируются по И; текст `q` — contains/insensitive по name/about;
 *  - keyset-пагинация по (createdAt DESC, id DESC) через common/cursor — детерминизм;
 *  - проекции: список/свайпы/карточка — полная (toCard);
 *  - недоступная карточка по id → 404.
 */

/** include для ПОЛНОЙ карточки (свайпы, /cards/{id}). */
const CARD_INCLUDE = {
  university: { select: { id: true, name: true, abbreviation: true } },
  direction: { select: { id: true, name: true } },
  campus: { select: { id: true, name: true } },
  interests: { include: { interest: { select: { id: true, name: true } } } },
  skills: { include: { skill: { select: { id: true, name: true } } } },
  lookingFor: { include: { lookingFor: { select: { id: true, name: true } } } },
  canHelp: { include: { canHelp: { select: { id: true, name: true } } } },
  achievements: { orderBy: { position: 'asc' }, select: { icon: true, title: true, description: true, position: true } },
  _count: { select: { referrals: true } },
} as const;

/**
 * include с моей реакцией на цель (LIKE/SKIP) — чтобы клиент знал, кого уже лайкнул/пропустил
 * и не давал лайкать повторно. reactionsReceived = реакции, где target = эта карточка;
 * фильтруем по actorId = наблюдатель.
 */
function cardInclude(viewerId: number) {
  return {
    ...CARD_INCLUDE,
    reactionsReceived: { where: { actorId: viewerId }, select: { type: true } },
  };
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Свайпы (ФТ-013): очередь ПОЛНЫХ карточек.
   * Исключения ФТ-016 + дополнительно — цели, на которые у меня УЖЕ есть реакция
   * (любая: LIKE или SKIP), чтобы не показывать их повторно.
   */
  async swipe(viewerId: number, q: SwipeQuery) {
    const cursor = decodeCursor(q.cursor);

    const where: Prisma.ProfileWhereInput = {
      ...visibilityWhere(viewerId),
      // цель не должна иметь входящей реакции от меня (reactions.actorId = viewerId)
      reactionsReceived: { none: { actorId: viewerId } },
      ...keysetWhere(cursor),
    };

    const rows = await this.prisma.profile.findMany({
      where,
      include: CARD_INCLUDE,
      orderBy: ORDER_BY,
      take: q.limit + 1, // +1 «зонд» для вычисления nextCursor
    });

    const { items, nextCursor } = paginate(rows, q.limit);
    return { items: items.map(toCard), nextCursor };
  }

  /**
   * Список (ФТ-019): КОМПАКТНЫЕ карточки с фильтрами по И.
   * Пустой items — валидный ответ (пустое состояние), не ошибка.
   */
  async list(viewerId: number, q: CatalogListQuery) {
    const cursor = decodeCursor(q.cursor);

    // База (видимость + фильтры) без keyset — по ней считаем total подходящих.
    const baseWhere: Prisma.ProfileWhereInput = {
      ...visibilityWhere(viewerId),
      ...filtersWhere(q),
    };
    const where: Prisma.ProfileWhereInput = { ...baseWhere, ...keysetWhere(cursor) };

    // Список отдаёт полную проекцию: клиент строит из неё и «Список», и «Ленту»
    // (о себе, темы, чипсы Ищет/Может, счётчик совпадений) без второго запроса.
    const [rows, total] = await Promise.all([
      this.prisma.profile.findMany({
        where,
        include: cardInclude(viewerId),
        orderBy: ORDER_BY,
        take: q.limit + 1,
      }),
      // total — общее число подходящих под фильтры (для счётчика «Показать N»),
      // не зависит от текущей страницы пагинации.
      this.prisma.profile.count({ where: baseWhere }),
    ]);

    const { items, nextCursor } = paginate(rows, q.limit);
    return { items: items.map(toCard), nextCursor, total };
  }

  /**
   * Полная карточка по id (раскрытие из списка).
   * Недоступна по предикату (своя/скрытая/забаненная/заблокированная) → 404 (ФТ-016).
   */
  async card(viewerId: number, targetUserId: number) {
    const available = await isCardAvailable(this.prisma, viewerId, targetUserId);
    if (!available) throw ApiError.notFound('Карточка недоступна');

    // Профиль гарантированно существует и виден — тянем полную проекцию.
    const p = await this.prisma.profile.findUnique({
      where: { id: targetUserId },
      include: cardInclude(viewerId),
    });
    // Теоретическая гонка (удалён между проверкой и чтением) → тоже 404.
    if (!p) throw ApiError.notFound('Карточка недоступна');
    return toCard(p);
  }

  /**
   * Витрина для велком-экрана онбординга: несколько реальных активных профилей
   * с аватарками. Доступна гостю (ещё без профиля), поэтому без предикатов видимости —
   * только публичные поля (имя, вуз, фото, короткая строка «ищет/даёт»).
   */
  async showcase() {
    const rows = await this.prisma.profile.findMany({
      where: { status: 'ACTIVE', photoUrl: { not: null } },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        name: true,
        photoUrl: true,
        university: { select: { name: true, abbreviation: true } },
        lookingFor: { take: 1, include: { lookingFor: { select: { name: true } } } },
        canHelp: { take: 1, include: { canHelp: { select: { name: true } } } },
      },
    });
    return rows.map((p) => {
      const seek = p.lookingFor[0]?.lookingFor?.name;
      const give = p.canHelp[0]?.canHelp?.name;
      const line = seek ? 'ищет ' + seek.toLowerCase() : give ? 'даёт ' + give.toLowerCase() : 'на кампусе';
      return {
        name: p.name,
        uni: p.university?.abbreviation || p.university?.name || '',
        photoUrl: p.photoUrl,
        line,
      };
    });
  }
}

// ─── Пагинация и сортировка (keyset по createdAt DESC, id DESC) ───────────

/** Детерминированный порядок для keyset: новые выше, тай-брейк по id. */
const ORDER_BY: Prisma.ProfileOrderByWithRelationInput[] = [
  { createdAt: 'desc' },
  { id: 'desc' },
];

/**
 * where-фрагмент keyset: строго «после» курсора при порядке (createdAt DESC, id DESC).
 * Условие: createdAt < c.createdAt ИЛИ (createdAt = c.createdAt И id < c.id).
 */
function keysetWhere(cursor: { createdAt: Date; id: number } | null): Prisma.ProfileWhereInput {
  if (!cursor) return {};
  return {
    OR: [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ],
  };
}

/** Обрезает «зонд» и вычисляет nextCursor по последнему элементу страницы. */
function paginate<T extends { id: number; createdAt: Date }>(rows: T[], limit: number) {
  const hasMore = rows.length > limit;
  const items = hasMore ? rows.slice(0, limit) : rows;
  const last = items[items.length - 1];
  const nextCursor = hasMore && last ? encodeCursor({ createdAt: last.createdAt, id: last.id }) : null;
  return { items, nextCursor };
}

// ─── Фильтры списка (ФТ-019, комбинируются по И) ──────────────────────────

/**
 * Собирает where из фильтров запроса. Скалярные id — прямое равенство;
 * теги (M2M) — `some` по соответствующему id; текст — contains/insensitive
 * по name ИЛИ about. Неуказанные фильтры не добавляют условий.
 */
function filtersWhere(q: CatalogListQuery): Prisma.ProfileWhereInput {
  const and: Prisma.ProfileWhereInput[] = [];

  // Скалярные фасеты поддерживают и одиночный id (совместимость), и мультивыбор (…Ids).
  const uniq = (a: number[]) => Array.from(new Set(a));
  const merge = (single: number | undefined, many: number[] | undefined) =>
    uniq([...(single !== undefined ? [single] : []), ...(many ?? [])]);

  const uniIds = merge(q.universityId, q.universityIds);
  if (uniIds.length) and.push({ universityId: { in: uniIds } });
  const dirIds = merge(q.directionId, q.directionIds);
  if (dirIds.length) and.push({ directionId: { in: dirIds } });
  const campIds = merge(q.campusId, q.campusIds);
  if (campIds.length) and.push({ campusId: { in: campIds } });
  if (q.course !== undefined) and.push({ course: q.course });
  const levels = Array.from(
    new Set([...(q.educationLevel !== undefined ? [q.educationLevel] : []), ...(q.educationLevels ?? [])]),
  );
  if (levels.length) and.push({ educationLevel: { in: levels } });

  // Теги: каждый выбранный id должен присутствовать (И между разными фильтрами,
  // а внутри одного фильтра — «есть хотя бы одна связь с этим id»).
  for (const id of q.interestIds ?? []) and.push({ interests: { some: { interestId: id } } });
  for (const id of q.skillIds ?? []) and.push({ skills: { some: { skillId: id } } });
  for (const id of q.lookingForIds ?? []) and.push({ lookingFor: { some: { lookingForId: id } } });
  for (const id of q.canHelpIds ?? []) and.push({ canHelp: { some: { canHelpId: id } } });

  if (q.q) {
    and.push({
      OR: [
        { name: { contains: q.q, mode: 'insensitive' } },
        { about: { contains: q.q, mode: 'insensitive' } },
      ],
    });
  }

  return and.length ? { AND: and } : {};
}

// ─── Проекции карточек (свой аналог, без импорта из profile) ──────────────

/** Полная публичная карточка (свайпы, /cards/{id}). */
function toCard(p: any) {
  return {
    id: p.id,
    name: p.name,
    username: p.username ?? null,
    photoUrl: p.photoUrl ?? null, // null → плейсхолдер на клиенте (ФТ-004)
    university: p.university,
    direction: p.direction,
    campus: p.campus ?? null,
    course: p.course ?? null,
    educationLevel: p.educationLevel,
    gender: p.gender ?? null,
    age: p.age ?? null,
    jobStatus: p.jobStatus ?? null,
    company: p.company ?? null,
    about: p.about,
    workingOn: p.workingOn ?? null,
    links: p.links ?? [],
    referralCount: p._count?.referrals ?? 0,
    // Моя реакция на эту карточку (для запрета повторного лайка на клиенте).
    likedByMe: Array.isArray(p.reactionsReceived) && p.reactionsReceived.some((r: any) => r.type === 'LIKE'),
    reactedByMe: Array.isArray(p.reactionsReceived) && p.reactionsReceived.length > 0,
    interests: p.interests.map((x: any) => x.interest),
    skills: p.skills.map((x: any) => x.skill),
    lookingFor: p.lookingFor.map((x: any) => x.lookingFor),
    canHelp: p.canHelp.map((x: any) => x.canHelp),
    achievements: (p.achievements ?? []).map((a: any) => ({
      icon: a.icon,
      title: a.title,
      description: a.description ?? null,
      position: a.position,
    })),
  };
}
