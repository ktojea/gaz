import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { ActivityCreateInput, ActivityListQuery, ActivityReportInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EventsService } from '../events/events.service';
import { ApiError } from '../common/api-error';
import { encodeCursor, decodeCursor } from '../common/cursor';

const AUTHOR_SELECT = {
  select: {
    id: true,
    name: true,
    username: true,
    photoUrl: true,
    university: { select: { id: true, name: true, abbreviation: true } },
  },
} as const;

const MAX_FUTURE_PER_AUTHOR = 5;

@Injectable()
export class ActivitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly events: EventsService,
  ) {}

  /** Автор доступен зрителю: не скрыт/забанен и нет блока в любую сторону. Своё — всегда видно. */
  private authorVisibleOr(viewerId: number): Prisma.ActivityWhereInput {
    return {
      OR: [
        { authorId: viewerId },
        {
          author: {
            status: { notIn: ['HIDDEN', 'BANNED'] },
            blocksAgainst: { none: { blockerId: viewerId } },
            blocksMade: { none: { targetId: viewerId } },
          },
        },
      ],
    };
  }

  async create(authorId: number, input: ActivityCreateInput) {
    const isVoice = input.kind === 'VOICE';
    const eventAt = new Date(input.eventAt);
    // Беседка может стартовать «сейчас» (допуск 5 мин назад); событие — строго в будущем.
    const minStart = Date.now() - (isVoice ? 5 * 60_000 : 0);
    if (Number.isNaN(eventAt.getTime()) || eventAt.getTime() <= minStart) {
      throw ApiError.validation(
        isVoice ? 'Время старта беседки не может быть в прошлом' : 'Дата-время события должно быть в будущем',
        { eventAt: 'В прошлом' },
      );
    }
    const futureCount = await this.prisma.activity.count({
      where: { authorId, eventAt: { gt: new Date() } },
    });
    if (futureCount >= MAX_FUTURE_PER_AUTHOR) {
      throw ApiError.conflict(`Можно вести не более ${MAX_FUTURE_PER_AUTHOR} активных активностей`);
    }
    const created = await this.prisma.activity.create({
      data: {
        authorId,
        kind: input.kind,
        title: input.title,
        description: input.description ?? null,
        category: input.category ?? null,
        place: isVoice ? (input.place ?? null) : input.place!,
        eventAt,
        capacity: input.capacity ?? null,
        speakerCapacity: isVoice ? (input.speakerCapacity ?? null) : null,
        liveStatus: isVoice ? 'SCHEDULED' : null,
      },
      select: { id: true },
    });
    // Воронка беседки (SR-42): фиксируем создание голосовой комнаты.
    if (isVoice) void this.events.logVoice(authorId, 'voice_room_created');
    return this.detail(authorId, created.id);
  }

  /** Лента предстоящих активностей с фильтрами и keyset по (eventAt ASC, id ASC). */
  async list(viewerId: number, q: ActivityListQuery) {
    const cursor = decodeCursor(q.cursor);
    // Строго разделяем ленты: события (EVENT) и беседки (VOICE) не смешиваются.
    // Беседки: будущие ИЛИ идущие сейчас (LIVE может иметь eventAt в прошлом). События: только будущие.
    const isVoice = q.kind === 'VOICE';
    const and: Prisma.ActivityWhereInput[] = [
      { kind: isVoice ? 'VOICE' : 'EVENT' },
      isVoice ? { OR: [{ eventAt: { gt: new Date() } }, { liveStatus: 'LIVE' }] } : { eventAt: { gt: new Date() } },
      this.authorVisibleOr(viewerId),
    ];

    if (q.category) and.push({ category: q.category });

    const authorWhere: Prisma.ProfileWhereInput = {};
    if (q.universityId !== undefined) authorWhere.universityId = q.universityId;
    if (q.campusId !== undefined) authorWhere.campusId = q.campusId;
    if (q.mine) {
      const me = await this.prisma.profile.findUnique({ where: { id: viewerId }, select: { universityId: true } });
      if (me) authorWhere.universityId = me.universityId;
    }
    if (Object.keys(authorWhere).length) and.push({ author: authorWhere });

    // total — счётчик под текущими фильтрами (без пагинации): для бейджа в таб-баре.
    const total = await this.prisma.activity.count({ where: { AND: and } });

    if (cursor) {
      and.push({
        OR: [
          { eventAt: { gt: cursor.createdAt } },
          { eventAt: cursor.createdAt, id: { gt: cursor.id } },
        ],
      });
    }

    const rows = await this.prisma.activity.findMany({
      where: { AND: and },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { participants: true } },
        participants: { where: { profileId: viewerId }, select: { profileId: true } },
      },
      orderBy: [{ eventAt: 'asc' }, { id: 'asc' }],
      take: q.limit + 1,
    });

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const last = items[items.length - 1];
    const nextCursor = hasMore && last ? encodeCursor({ createdAt: last.eventAt, id: last.id }) : null;
    return { items: items.map((a) => this.toCard(a, viewerId)), nextCursor, total };
  }

  /** Мои активности: созданные мной + те, куда я вступил (включая прошедшие). */
  async mine(viewerId: number) {
    const rows = await this.prisma.activity.findMany({
      where: { OR: [{ authorId: viewerId }, { participants: { some: { profileId: viewerId } } }] },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { participants: true } },
        participants: { where: { profileId: viewerId }, select: { profileId: true } },
      },
      orderBy: [{ eventAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return rows.map((a) => this.toCard(a, viewerId));
  }

  /** Детальная карточка со списком участников. Недоступна по видимости → 404. */
  async detail(viewerId: number, id: number) {
    const a = await this.prisma.activity.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { participants: true } },
        participants: {
          orderBy: { createdAt: 'asc' },
          include: { profile: { select: { id: true, name: true, username: true, photoUrl: true } } },
        },
        voiceParticipants: {
          where: { leftAt: null },
          orderBy: { joinedAt: 'asc' },
          include: { profile: { select: { id: true, name: true, username: true, photoUrl: true } } },
        },
      },
    });
    if (!a) throw ApiError.notFound('Активность недоступна');
    const joined = a.participants.some((p) => p.profileId === viewerId);
    return {
      ...this.toCardBase(a, viewerId, joined),
      participants: a.participants.map((p) => p.profile),
      // Для беседки — участники с ролями (SR-34); для событий массив пуст.
      voiceParticipants: a.voiceParticipants.map((v) => ({
        profileId: v.profile.id,
        name: v.profile.name,
        username: v.profile.username,
        photoUrl: v.profile.photoUrl,
        role: v.role,
        handRaised: v.handRaised,
      })),
    };
  }

  async join(viewerId: number, id: number) {
    const a = await this.prisma.activity.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      include: { _count: { select: { participants: true } }, participants: { where: { profileId: viewerId }, select: { profileId: true } } },
    });
    if (!a) throw ApiError.notFound('Активность недоступна');
    if (a.authorId === viewerId) throw ApiError.conflict('Это твоя активность — ты организатор');
    if (a.eventAt.getTime() <= Date.now()) throw ApiError.conflict('Активность уже прошла');
    const already = a.participants.length > 0;
    if (!already && a.capacity != null && a._count.participants >= a.capacity) {
      throw ApiError.conflict('Мест уже нет');
    }
    await this.prisma.activityParticipant.upsert({
      where: { activityId_profileId: { activityId: id, profileId: viewerId } },
      create: { activityId: id, profileId: viewerId },
      update: {},
    });
    return this.detail(viewerId, id);
  }

  async leave(viewerId: number, id: number): Promise<void> {
    await this.prisma.activityParticipant.deleteMany({ where: { activityId: id, profileId: viewerId } });
  }

  async remove(viewerId: number, id: number): Promise<void> {
    const a = await this.prisma.activity.findUnique({ where: { id }, select: { authorId: true } });
    if (!a) throw ApiError.notFound('Активность не найдена');
    if (a.authorId !== viewerId) throw ApiError.forbidden('Можно удалить только свою активность');
    await this.prisma.activity.delete({ where: { id } });
  }

  async report(viewerId: number, id: number, input: ActivityReportInput) {
    const a = await this.prisma.activity.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      include: { author: { select: { id: true, name: true, username: true, telegramId: true } } },
    });
    if (!a) throw ApiError.notFound('Активность недоступна');
    const reason = input.reason.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    await this.notifications.notifyAdmin(
      `🚩 <b>Жалоба на активность</b> #${a.id}\n` +
        `«${a.title}» — автор ${a.author.name}${a.author.username ? ' @' + a.author.username : ''} (tg ${a.author.telegramId})\n\n` +
        `Причина: ${reason}`,
    );
    return { ok: true };
  }

  // ─── Проекции ───
  private toCardBase(a: any, viewerId: number, joined: boolean) {
    return {
      id: a.id,
      kind: a.kind,
      title: a.title,
      description: a.description ?? null,
      category: a.category ?? null,
      place: a.place ?? null,
      eventAt: a.eventAt.toISOString(),
      capacity: a.capacity ?? null,
      coverUrl: a.coverUrl ?? null,
      participantsCount: a._count?.participants ?? 0,
      joined,
      isMine: a.authorId === viewerId,
      author: a.author,
      // Дельта VOICE (SPEC-VOICE-01): для событий поля null/0.
      liveStatus: a.liveStatus ?? null,
      speakerCapacity: a.speakerCapacity ?? null,
      liveCount: a.liveCount ?? 0,
    };
  }

  private toCard(a: any, viewerId: number) {
    const joined = Array.isArray(a.participants) && a.participants.some((p: any) => p.profileId === viewerId);
    return this.toCardBase(a, viewerId, joined);
  }
}
