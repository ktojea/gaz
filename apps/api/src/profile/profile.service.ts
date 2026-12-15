import { Injectable } from '@nestjs/common';
import type { ProfileWriteInput, ProfilePatchInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';
import { checkReferenceInvariants, type ReferenceSnapshot } from './profile.invariants';

const CARD_INCLUDE = {
  university: { select: { id: true, name: true, abbreviation: true } },
  direction: { select: { id: true, name: true } },
  campus: { select: { id: true, name: true } },
  interests: { include: { interest: { select: { id: true, name: true } } } },
  skills: { include: { skill: { select: { id: true, name: true } } } },
  lookingFor: { include: { lookingFor: { select: { id: true, name: true } } } },
  canHelp: { include: { canHelp: { select: { id: true, name: true } } } },
  // Достижения (SPEC-ACH-01) — в порядке position, публичная проекция без служебных полей.
  achievements: { orderBy: { position: 'asc' }, select: { icon: true, title: true, description: true, position: true } },
  // Счётчик приглашённых (публичный) — сколько людей пришло по моей реф-ссылке.
  _count: { select: { referrals: true } },
} as const;

/** Данные Telegram, из которых берём username/фото (фото не загружается — ФТ-004). */
interface Identity {
  username?: string;
  photoUrl?: string;
  /** реферальная метка из deep-link (start_param), напр. "ref42". */
  startParam?: string;
}

/** Разбирает реферальную метку "ref<profileId>" → id пригласившего профиля или null. */
export function parseReferralParam(startParam?: string): number | null {
  if (!startParam) return null;
  const m = /^ref(\d+)$/.exec(startParam.trim());
  if (!m) return null;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  /** Полная публичная карточка по id профиля (используется сессией и раскрытием в списке). */
  async getByIdPublic(profileId: number) {
    const p = await this.prisma.profile.findUnique({ where: { id: profileId }, include: CARD_INCLUDE });
    if (!p) throw ApiError.notFound('Профиль не найден');
    return this.toCard(p);
  }

  /** Свой профиль целиком (GET /me/profile). */
  async getMine(profileId: number) {
    return this.getByIdPublic(profileId);
  }

  /**
   * SR-36 / SPEC-CTC-01 §3.2: поиск публичной карточки по telegram-нику.
   * Нормализация: срез ведущего `@`, регистронезависимо. Только ACTIVE.
   * 404 — если ника нет/сменён или профиль скрыт/забанен.
   */
  async findByUsernamePublic(rawUsername: string) {
    const username = rawUsername.trim().replace(/^@/, '');
    if (!username) throw ApiError.notFound('Профиль не найден');
    const p = await this.prisma.profile.findFirst({
      where: { username: { equals: username, mode: 'insensitive' }, status: 'ACTIVE' },
      include: CARD_INCLUDE,
    });
    if (!p) throw ApiError.notFound('Профиль не найден');
    return this.toCard(p);
  }

  /**
   * SR-35 / SPEC-CTC-01 §6.1: резолв публичной карточки по telegram_id автора
   * (для определения по пересылке в боте). null — если профиля нет или он не ACTIVE.
   */
  async findByTelegramIdPublic(telegramId: number) {
    const p = await this.prisma.profile.findFirst({
      where: { telegramId: BigInt(telegramId), status: 'ACTIVE' },
      include: CARD_INCLUDE,
    });
    return p ? this.toCard(p) : null;
  }

  /** id профиля по telegram_id (или null) — для бота: определить, кто написал. */
  async findIdByTelegramId(telegramId: number): Promise<number | null> {
    const p = await this.prisma.profile.findUnique({
      where: { telegramId: BigInt(telegramId) },
      select: { id: true },
    });
    return p?.id ?? null;
  }

  /**
   * SR-35 фолбэк: недавние люди, открывавшие мой Telegram (события chat_click),
   * дедуп по актору, свежие сверху — короткий список кандидатов для бота.
   */
  async recentOpenerCandidates(
    receiverProfileId: number,
    limit = 3,
  ): Promise<Array<{ id: number; name: string; username: string | null }>> {
    const take = Math.min(Math.max(limit, 1), 5);
    return this.prisma.$queryRaw<Array<{ id: number; name: string; username: string | null }>>`
      SELECT p.id, p.name, p.username
      FROM events e
      JOIN profiles p ON p.telegram_id = e.telegram_id
      WHERE e.type = 'chat_click'
        AND e.target_profile_id = ${receiverProfileId}
        AND p.status = 'ACTIVE'
        AND p.id <> ${receiverProfileId}
      GROUP BY p.id
      ORDER BY MAX(e.created_at) DESC
      LIMIT ${take}`;
  }

  /**
   * Рейтинг по приглашённым: топ-профили по числу рефералов + место текущего.
   * Ранг считаем оконной функцией. В топе только те, у кого есть приглашённые.
   */
  async referralLeaderboard(viewerProfileId: number) {
    const rows = await this.prisma.$queryRaw<
      Array<{ id: number; name: string; username: string | null; photo_url: string | null; refs: number; rnk: number }>
    >`
      SELECT p.id, p.name, p.username, p.photo_url,
        CAST(count(r.id) AS int) AS refs,
        CAST(rank() OVER (ORDER BY count(r.id) DESC) AS int) AS rnk
      FROM profiles p
      LEFT JOIN profiles r ON r.referred_by_id = p.id
      WHERE p.status = 'ACTIVE'
      GROUP BY p.id
      HAVING count(r.id) > 0
      ORDER BY refs DESC, p.id ASC`;

    const top = rows.slice(0, 50).map((r) => ({
      rank: Number(r.rnk),
      id: r.id,
      name: r.name,
      username: r.username,
      photoUrl: r.photo_url,
      referralCount: Number(r.refs),
      isMe: r.id === viewerProfileId,
    }));
    const mine = rows.find((r) => r.id === viewerProfileId);
    return {
      top,
      me: mine ? { rank: Number(mine.rnk), referralCount: Number(mine.refs) } : { rank: null, referralCount: 0 },
      totalRanked: rows.length,
    };
  }

  private toCard(p: any) {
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

  // ─── Достижения (SPEC-ACH-01) ───────────────────────────────────────────

  /** Свои достижения по возрастанию position. */
  async getAchievements(profileId: number) {
    const rows = await this.prisma.achievement.findMany({
      where: { profileId },
      orderBy: { position: 'asc' },
      select: { icon: true, title: true, description: true, position: true },
    });
    return rows.map((a) => ({ icon: a.icon, title: a.title, description: a.description ?? null, position: a.position }));
  }

  /**
   * Атомарная замена всего списка достижений (add/edit/delete/reorder одним вызовом).
   * Порядок массива = порядок в карточке (position 0…N). Лимит ≤10 гарантирован zod-схемой.
   */
  async replaceAchievements(
    profileId: number,
    items: Array<{ icon: string; title: string; description?: string }>,
  ) {
    await this.prisma.$transaction([
      this.prisma.achievement.deleteMany({ where: { profileId } }),
      this.prisma.achievement.createMany({
        data: items.map((it, i) => ({
          profileId,
          icon: it.icon,
          title: it.title.trim(),
          description: it.description?.trim() ? it.description.trim() : null,
          position: i,
        })),
      }),
    ]);
    return this.getAchievements(profileId);
  }

  // ─── Фаза 4: запись профиля с проверкой инвариантов ─────────────────────

  /**
   * Создать профиль (завершение онбординга). Тело уже прошло zod-валидацию
   * (кардинальности, длины, URL). Здесь проверяем инварианты справочников,
   * затем создаём профиль вместе с M2M-связями в одной транзакции.
   */
  async create(telegramId: number, identity: Identity, input: ProfileWriteInput) {
    // 409 — профиль по этому telegramId уже существует.
    const existing = await this.prisma.profile.findUnique({ where: { telegramId: BigInt(telegramId) } });
    if (existing) throw ApiError.conflict('Профиль уже существует');

    await this.assertReferenceInvariants(input);

    // Реферер из start_param: привязываем, только если такой профиль существует.
    const referrerId = parseReferralParam(identity.startParam);
    let referredById: number | null = null;
    if (referrerId) {
      const referrer = await this.prisma.profile.findUnique({
        where: { id: referrerId },
        select: { id: true },
      });
      if (referrer) referredById = referrer.id;
    }

    const created = await this.prisma.$transaction(async (tx) => {
      return tx.profile.create({
        data: {
          telegramId: BigInt(telegramId),
          username: identity.username ?? null, // из Telegram
          photoUrl: identity.photoUrl ?? null, // из Telegram; фото не загружается (ФТ-004)
          referredById,
          name: input.name,
          universityId: input.universityId,
          directionId: input.directionId,
          campusId: input.campusId ?? null,
          course: input.course ?? null,
          educationLevel: input.educationLevel,
          gender: input.gender ?? null,
          age: input.age ?? null,
          jobStatus: input.jobStatus ?? null,
          company: input.company ?? null,
          about: input.about,
          workingOn: input.workingOn ?? null,
          links: input.links ?? [],
          interests: { create: input.interestIds.map((interestId) => ({ interestId })) },
          skills: { create: (input.skillIds ?? []).map((skillId) => ({ skillId })) },
          lookingFor: { create: input.lookingForIds.map((lookingForId) => ({ lookingForId })) },
          canHelp: { create: (input.canHelpIds ?? []).map((canHelpId) => ({ canHelpId })) },
        },
        select: { id: true },
      });
    });

    return this.getByIdPublic(created.id);
  }

  /**
   * Частичное обновление своего профиля. Пришедшие массивы тегов заменяют
   * соответствующий M2M-набор целиком; проверяем те же инварианты.
   */
  async patch(profileId: number, input: ProfilePatchInput) {
    const current = await this.prisma.profile.findUnique({
      where: { id: profileId },
      select: { universityId: true, directionId: true, campusId: true },
    });
    if (!current) throw ApiError.notFound('Профиль не найден');

    // Инварианты справочников считаем на «эффективном» наборе полей:
    // то, что пришло в PATCH, поверх текущих значений (ФТ-006–ФТ-010).
    const effective: ProfileWriteInput = {
      name: input.name ?? '',
      universityId: input.universityId ?? current.universityId,
      directionId: input.directionId ?? current.directionId,
      campusId: input.campusId !== undefined ? input.campusId : current.campusId,
      course: input.course,
      educationLevel: input.educationLevel ?? ('бакалавриат' as ProfileWriteInput['educationLevel']),
      interestIds: input.interestIds ?? [],
      skillIds: input.skillIds ?? [],
      lookingForIds: input.lookingForIds ?? [],
      canHelpIds: input.canHelpIds ?? [],
      about: input.about ?? '',
      // links в инвариантах справочников не участвует, но тип ProfileWriteInput
      // требует поле (zod .default([]) делает его обязательным в выводе типа).
      links: input.links ?? [],
    };
    await this.assertReferenceInvariants(effective, {
      // При PATCH теги проверяем только если поле реально пришло.
      checkInterests: input.interestIds !== undefined,
      checkSkills: input.skillIds !== undefined,
      checkLookingFor: input.lookingForIds !== undefined,
      checkCanHelp: input.canHelpIds !== undefined,
    });

    // Повторная проверка кардинальностей для заменяемых наборов (ФТ-008, ФТ-009).
    if (input.interestIds !== undefined && (input.interestIds.length < 1 || input.interestIds.length > 8)) {
      throw ApiError.validation('Интересов должно быть от 1 до 8', { interestIds: 'Требуется от 1 до 8 интересов' });
    }
    if (input.lookingForIds !== undefined && input.lookingForIds.length < 1) {
      throw ApiError.validation('Укажите хотя бы одно «что ищу»', { lookingForIds: 'Требуется минимум одно значение' });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.profile.update({
        where: { id: profileId },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.universityId !== undefined ? { universityId: input.universityId } : {}),
          ...(input.directionId !== undefined ? { directionId: input.directionId } : {}),
          ...(input.campusId !== undefined ? { campusId: input.campusId ?? null } : {}),
          ...(input.course !== undefined ? { course: input.course } : {}),
          ...(input.educationLevel !== undefined ? { educationLevel: input.educationLevel } : {}),
          ...(input.gender !== undefined ? { gender: input.gender ?? null } : {}),
          ...(input.age !== undefined ? { age: input.age ?? null } : {}),
          ...(input.jobStatus !== undefined ? { jobStatus: input.jobStatus ?? null } : {}),
          ...(input.company !== undefined ? { company: input.company ?? null } : {}),
          ...(input.about !== undefined ? { about: input.about } : {}),
          ...(input.workingOn !== undefined ? { workingOn: input.workingOn ?? null } : {}),
          ...(input.links !== undefined ? { links: input.links ?? [] } : {}),
        },
      });

      // Замена M2M-наборов целиком: удаляем прежние, вставляем новые.
      if (input.interestIds !== undefined) {
        await tx.profileInterest.deleteMany({ where: { profileId } });
        await tx.profileInterest.createMany({ data: input.interestIds.map((interestId) => ({ profileId, interestId })) });
      }
      if (input.skillIds !== undefined) {
        await tx.profileSkill.deleteMany({ where: { profileId } });
        await tx.profileSkill.createMany({ data: (input.skillIds ?? []).map((skillId) => ({ profileId, skillId })) });
      }
      if (input.lookingForIds !== undefined) {
        await tx.profileLookingFor.deleteMany({ where: { profileId } });
        await tx.profileLookingFor.createMany({
          data: input.lookingForIds.map((lookingForId) => ({ profileId, lookingForId })),
        });
      }
      if (input.canHelpIds !== undefined) {
        await tx.profileCanHelp.deleteMany({ where: { profileId } });
        await tx.profileCanHelp.createMany({ data: (input.canHelpIds ?? []).map((canHelpId) => ({ profileId, canHelpId })) });
      }
    });

    return this.getByIdPublic(profileId);
  }

  /** Скрытие/снятие скрытия (ФТ-018): status = HIDDEN | ACTIVE. */
  async setHidden(profileId: number, hidden: boolean) {
    const current = await this.prisma.profile.findUnique({ where: { id: profileId }, select: { id: true } });
    if (!current) throw ApiError.notFound('Профиль не найден');
    await this.prisma.profile.update({
      where: { id: profileId },
      data: { status: hidden ? 'HIDDEN' : 'ACTIVE' },
    });
    return this.getByIdPublic(profileId);
  }

  /** Удаление профиля (M2M и связанные записи уходят каскадом). Возврат в роль гостя. */
  async remove(profileId: number): Promise<void> {
    const current = await this.prisma.profile.findUnique({ where: { id: profileId }, select: { id: true } });
    if (!current) throw ApiError.notFound('Профиль не найден');
    await this.prisma.profile.delete({ where: { id: profileId } });
  }

  /**
   * Проверка инвариантов справочников (ФТ-007..ФТ-010):
   *   — все id существуют и isActive = true;
   *   — directionId и (если задан) campusId принадлежат universityId.
   * Сбор данных из БД — здесь; чистая логика проверки вынесена в
   * checkReferenceInvariants (profile.invariants.ts) для тестируемости.
   */
  private async assertReferenceInvariants(
    input: ProfileWriteInput,
    which: {
      checkInterests?: boolean;
      checkSkills?: boolean;
      checkLookingFor?: boolean;
      checkCanHelp?: boolean;
    } = { checkInterests: true, checkSkills: true, checkLookingFor: true, checkCanHelp: true },
  ) {
    const interestIds = which.checkInterests ? input.interestIds ?? [] : [];
    const skillIds = which.checkSkills ? input.skillIds ?? [] : [];
    const lookingForIds = which.checkLookingFor ? input.lookingForIds ?? [] : [];
    const canHelpIds = which.checkCanHelp ? input.canHelpIds ?? [] : [];

    const [university, direction, campus, interests, skills, lookingFor, canHelp] = await Promise.all([
      this.prisma.university.findUnique({ where: { id: input.universityId }, select: { id: true, isActive: true } }),
      this.prisma.direction.findUnique({
        where: { id: input.directionId },
        select: { id: true, isActive: true, universityId: true },
      }),
      input.campusId != null
        ? this.prisma.campus.findUnique({
            where: { id: input.campusId },
            select: { id: true, isActive: true, universityId: true },
          })
        : Promise.resolve(null),
      interestIds.length
        ? this.prisma.interest.findMany({ where: { id: { in: interestIds } }, select: { id: true, isActive: true } })
        : Promise.resolve([]),
      skillIds.length
        ? this.prisma.skill.findMany({ where: { id: { in: skillIds } }, select: { id: true, isActive: true } })
        : Promise.resolve([]),
      lookingForIds.length
        ? this.prisma.lookingFor.findMany({ where: { id: { in: lookingForIds } }, select: { id: true, isActive: true } })
        : Promise.resolve([]),
      canHelpIds.length
        ? this.prisma.canHelp.findMany({ where: { id: { in: canHelpIds } }, select: { id: true, isActive: true } })
        : Promise.resolve([]),
    ]);

    const snapshot: ReferenceSnapshot = {
      universityId: input.universityId,
      directionId: input.directionId,
      campusId: input.campusId ?? null,
      interestIds,
      skillIds,
      lookingForIds,
      canHelpIds,
      university,
      direction,
      campus,
      interests,
      skills,
      lookingFor,
      canHelp,
    };

    const fields = checkReferenceInvariants(snapshot);
    if (fields) throw ApiError.validation('Нарушены инварианты справочников', fields);
  }
}
