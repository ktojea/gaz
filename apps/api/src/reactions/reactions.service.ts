import { Injectable } from '@nestjs/common';
import type { ReactionWriteInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProfileService } from '../profile/profile.service';
import { ApiError } from '../common/api-error';
import { isCardAvailable } from '../catalog/visibility';

/**
 * Реакции и мэтчи (SR-17, Фаза 6).
 *
 * Правила:
 *  - действие над недоступной целью (сам себя / HIDDEN / BANNED / блок в любую
 *    сторону / нет профиля) → 404 через единый предикат isCardAvailable (ФТ-016);
 *  - PUT идемпотентен: повтор той же реакции не плодит дубль благодаря upsert
 *    по уникальной паре (actorId, targetId) (ФТ-017);
 *  - взаимный LIKE фиксирует мэтч и шлёт уведомление обоим (дедуп по notifiedA/B).
 */
@Injectable()
export class ReactionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly profile: ProfileService,
  ) {}

  async react(actorId: number, targetUserId: number, input: ReactionWriteInput) {
    // (ФТ-016) недоступная цель — 404. Покрывает реакцию на себя и заблокированных.
    if (!(await isCardAvailable(this.prisma, actorId, targetUserId))) {
      throw ApiError.notFound('Профиль недоступен');
    }

    // Было ли уже что-то от наблюдателя к цели — чтобы не слать уведомление на повторный лайк.
    const prior = await this.prisma.reaction.findUnique({
      where: { actorId_targetId: { actorId, targetId: targetUserId } },
      select: { type: true },
    });

    // (ФТ-017) идемпотентный upsert по уникальной паре: повтор не создаёт дубль,
    // а обновляет тип и возвращает текущее состояние (контроллер отдаёт 200).
    await this.prisma.reaction.upsert({
      where: { actorId_targetId: { actorId, targetId: targetUserId } },
      create: { actorId, targetId: targetUserId, type: input.type },
      update: { type: input.type },
    });

    // SKIP никогда не даёт мэтч.
    if (input.type !== 'LIKE') {
      return { type: input.type, match: false, matchedUser: null };
    }

    // Ищем встречный LIKE (цель ранее лайкнула наблюдателя).
    const reciprocal = await this.prisma.reaction.findUnique({
      where: { actorId_targetId: { actorId: targetUserId, targetId: actorId } },
      select: { type: true },
    });

    if (!reciprocal || reciprocal.type !== 'LIKE') {
      // Односторонний лайк — мэтча пока нет. Уведомляем цель, если лайк НОВЫЙ (не повтор).
      if (!prior || prior.type !== 'LIKE') {
        const target = await this.prisma.profile.findUnique({ where: { id: targetUserId }, select: { telegramId: true } });
        if (target) void this.notifications.notifyLike(Number(target.telegramId));
      }
      return { type: input.type, match: false, matchedUser: null };
    }

    // Взаимный LIKE → фиксируем мэтч и уведомляем обоих.
    await this.ensureMatch(actorId, targetUserId);

    const matchedUser = await this.profile.getByIdPublic(targetUserId);
    return { type: input.type, match: true, matchedUser };
  }

  /**
   * Идемпотентно создаёт мэтч по нормализованной паре (меньший id → userAId)
   * и однократно уведомляет обоих участников.
   *
   * Нормализация userA < userB гарантирует единственность записи независимо от
   * того, кто из пары среагировал вторым: уникальный индекс (userAId, userBId)
   * ловит гонку, а мы её мягко проглатываем (P2002).
   */
  private async ensureMatch(a: number, b: number): Promise<void> {
    const userAId = Math.min(a, b);
    const userBId = Math.max(a, b);

    let match = await this.prisma.match.findUnique({
      where: { userAId_userBId: { userAId, userBId } },
    });

    if (!match) {
      try {
        match = await this.prisma.match.create({ data: { userAId, userBId } });
      } catch (e: any) {
        // Гонка: параллельный встречный лайк уже создал мэтч — перечитываем.
        if (e?.code === 'P2002') {
          match = await this.prisma.match.findUnique({
            where: { userAId_userBId: { userAId, userBId } },
          });
        } else {
          throw e;
        }
      }
    }

    if (!match) return;

    // Уже уведомлены оба — второй раз не шлём (дедуп по notifiedA/B).
    if (match.notifiedA && match.notifiedB) return;

    // Нужны telegramId обоих участников для отправки через бота.
    const [profA, profB] = await Promise.all([
      this.prisma.profile.findUnique({ where: { id: userAId }, select: { telegramId: true } }),
      this.prisma.profile.findUnique({ where: { id: userBId }, select: { telegramId: true } }),
    ]);
    if (!profA || !profB) return;

    // Отправка мягкая (стаб/недоставка не должны валить запрос).
    await this.notifications.notifyMatch(Number(profA.telegramId), Number(profB.telegramId));

    // После успешной отправки помечаем обоих уведомлёнными.
    await this.prisma.match.update({
      where: { id: match.id },
      data: { notifiedA: true, notifiedB: true },
    });
  }

  /**
   * Входящие симпатии: кто лайкнул меня и это ещё НЕ взаимно (иначе — в мэтчах).
   * Учитывает видимость/блокировки (ФТ-016). Возвращает публичные карточки.
   */
  async incomingLikes(profileId: number, cursor?: number, limit = 20) {
    const take = Math.min(Math.max(limit, 1), 50);
    // Keyset по id реакции (DESC). Берём take+1 «сырых», чтобы узнать, есть ли ещё страница.
    const raws = await this.prisma.reaction.findMany({
      where: { targetId: profileId, type: 'LIKE', ...(cursor ? { id: { lt: cursor } } : {}) },
      orderBy: { id: 'desc' },
      take: take + 1,
      select: { id: true, actorId: true, seenByTargetAt: true },
    });
    const hasMore = raws.length > take;
    const page = hasMore ? raws.slice(0, take) : raws;
    const nextCursor = hasMore ? page[page.length - 1].id : null;
    if (!page.length) return { items: [], nextCursor };

    // Мои встречные лайки — чтобы исключить уже взаимные пары.
    const actorIds = page.map((r) => r.actorId);
    const mine = await this.prisma.reaction.findMany({
      where: { actorId: profileId, targetId: { in: actorIds }, type: 'LIKE' },
      select: { targetId: true },
    });
    const likedBack = new Set(mine.map((r) => r.targetId));

    const items = [];
    for (const r of page) {
      if (likedBack.has(r.actorId)) continue; // это мэтч — покажется в /me/matches
      if (!(await isCardAvailable(this.prisma, profileId, r.actorId))) continue;
      const card = await this.profile.getByIdPublic(r.actorId);
      // SR-33: seen — видел ли получатель этот входящий лайк ранее (для всплывашки «новые симпатии»).
      items.push({ ...card, seen: r.seenByTargetAt !== null });
    }
    return { items, nextCursor };
  }

  /**
   * SR-33: помечает входящие лайки (targetId = profileId) просмотренными.
   * Идемпотентно — обновляет только ещё непросмотренные (seenByTargetAt = null),
   * поэтому исходный момент первого просмотра не перезаписывается.
   * actorIds не задан → помечаем все непросмотренные входящие лайки.
   */
  async markLikesSeen(profileId: number, actorIds?: number[]): Promise<{ updated: number }> {
    if (actorIds && actorIds.length === 0) return { updated: 0 };
    const res = await this.prisma.reaction.updateMany({
      where: {
        targetId: profileId,
        type: 'LIKE',
        seenByTargetAt: null,
        ...(actorIds ? { actorId: { in: actorIds } } : {}),
      },
      data: { seenByTargetAt: new Date() },
    });
    return { updated: res.count };
  }

  /**
   * Список мэтчей текущего профиля с публичной карточкой ДРУГОГО участника.
   * profileId может стоять как в userAId, так и в userBId (нормализованная пара).
   */
  async myMatches(profileId: number, cursor?: number, limit = 20) {
    const take = Math.min(Math.max(limit, 1), 50);
    const raws = await this.prisma.match.findMany({
      where: { OR: [{ userAId: profileId }, { userBId: profileId }], ...(cursor ? { id: { lt: cursor } } : {}) },
      orderBy: { id: 'desc' },
      take: take + 1,
      select: { id: true, userAId: true, userBId: true, createdAt: true },
    });
    const hasMore = raws.length > take;
    const page = hasMore ? raws.slice(0, take) : raws;
    const nextCursor = hasMore ? page[page.length - 1].id : null;

    const items = await Promise.all(
      page.map(async (m) => {
        const otherId = m.userAId === profileId ? m.userBId : m.userAId;
        const user = await this.profile.getByIdPublic(otherId);
        return { matchId: m.id, createdAt: m.createdAt, user };
      }),
    );
    return { items, nextCursor };
  }

  /**
   * SR-34 / SPEC-CTC-01: кто перешёл в мой Telegram через gaz.
   * Источник — события `chat_click` (target_profile_id = я), дедуплицированные по
   * актору (одна строка на человека по последнему переходу), свежие сверху.
   * Актор резолвится в профиль по `profiles.telegram_id`; учитываются видимость/блоки.
   * Keyset-пагинация по (openedAt, profileId): курсор — строка "<ISO>~<id>".
   */
  async tgOpeners(profileId: number, cursor?: string, limit = 20) {
    const take = Math.min(Math.max(limit, 1), 50);

    // Разбор keyset-курсора "<openedAtISO>~<profileId>".
    let beforeAt: Date | null = null;
    let beforeId: number | null = null;
    if (cursor) {
      const sep = cursor.lastIndexOf('~');
      if (sep > 0) {
        const at = new Date(cursor.slice(0, sep));
        const id = Number(cursor.slice(sep + 1));
        if (!Number.isNaN(at.getTime()) && Number.isInteger(id)) {
          beforeAt = at;
          beforeId = id;
        }
      }
    }

    // Агрегируем переходы по актору, затем keyset-фильтр во внешнем запросе.
    // Берём take+1, чтобы понять, есть ли ещё страница.
    const rows = await this.prisma.$queryRaw<
      Array<{ profile_id: number; opened_at: Date; opens: number }>
    >`
      SELECT * FROM (
        SELECT p.id AS profile_id, MAX(e.created_at) AS opened_at, CAST(count(*) AS int) AS opens
        FROM events e
        JOIN profiles p ON p.telegram_id = e.telegram_id
        WHERE e.type = 'chat_click'
          AND e.target_profile_id = ${profileId}
          AND p.status = 'ACTIVE'
          AND p.id <> ${profileId}
        GROUP BY p.id
      ) t
      WHERE ${beforeAt === null}::boolean
         OR t.opened_at < ${beforeAt}
         OR (t.opened_at = ${beforeAt} AND t.profile_id < ${beforeId})
      ORDER BY t.opened_at DESC, t.profile_id DESC
      LIMIT ${take + 1}`;

    const hasMore = rows.length > take;
    const page = hasMore ? rows.slice(0, take) : rows;
    const last = page[page.length - 1];
    const nextCursor = hasMore && last ? `${last.opened_at.toISOString()}~${last.profile_id}` : null;
    if (!page.length) return { items: [], nextCursor };

    // Публичная карточка актора + метаданные перехода; уважаем видимость/блоки (ФТ-016).
    const items = [];
    for (const r of page) {
      if (!(await isCardAvailable(this.prisma, profileId, r.profile_id))) continue;
      const card = await this.profile.getByIdPublic(r.profile_id);
      items.push({ ...card, openedAt: r.opened_at, opensCount: r.opens });
    }
    return { items, nextCursor };
  }
}
