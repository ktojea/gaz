import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Prisma } from '@prisma/client';
import { AccessToken, RoomServiceClient, TrackType, WebhookReceiver } from 'livekit-server-sdk';
import type {
  VoiceTokenResponse,
  VoiceRole,
  VoiceGrantInput,
  VoiceModerateInput,
  VoiceParticipant,
} from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { EventsService } from '../events/events.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ApiError } from '../common/api-error';

/** Имя LiveKit-комнаты для беседки-активности (детерминированное). */
export function roomNameFor(activityId: number): string {
  return `gaz-act-${activityId}`;
}

/** Обратный разбор `gaz-act-<id>` → id активности (null, если формат чужой). */
export function activityIdFromRoom(room: string): number | null {
  const m = /^gaz-act-(\d+)$/.exec(room);
  return m ? Number(m[1]) : null;
}

/** LiveKit identity участника ↔ profileId. */
const identityFor = (profileId: number) => `p${profileId}`;
const profileIdFromIdentity = (identity: string): number | null => {
  const m = /^p(\d+)$/.exec(identity);
  return m ? Number(m[1]) : null;
};

const PARTICIPANT_SELECT = {
  role: true,
  handRaised: true,
  profile: { select: { id: true, name: true, username: true, photoUrl: true } },
} as const;

/**
 * Беседка (SPEC-VOICE-01). Выдача LiveKit access-token с ролевыми grants (SR-36),
 * гейты доступа (видимость/бан/жизненный цикл/вместимость) и синхронизация роли/присутствия
 * в `VoiceParticipantState`. Запись голоса не ведётся (152-ФЗ, SR-43).
 */
@Injectable()
export class VoiceService {
  private readonly log = new Logger(VoiceService.name);

  constructor(
    private readonly cfg: ConfigService,
    private readonly prisma: PrismaService,
    private readonly events: EventsService,
    private readonly notifications: NotificationsService,
  ) {}

  private creds() {
    const url = this.cfg.get<string>('LIVEKIT_URL') || '';
    const key = this.cfg.get<string>('LIVEKIT_API_KEY') || '';
    const secret = this.cfg.get<string>('LIVEKIT_API_SECRET') || '';
    if (!url || !key || !secret) {
      throw new ServiceUnavailableException('Голосовые беседки ещё не подключены.');
    }
    return { url, key, secret };
  }

  /** RoomServiceClient работает по HTTP(S)-эндпоинту LiveKit (не по ws). */
  private roomClient(): RoomServiceClient {
    const { url, key, secret } = this.creds();
    const httpUrl = url.replace(/^wss:/, 'https:').replace(/^ws:/, 'http:');
    return new RoomServiceClient(httpUrl, key, secret);
  }

  private participantMeta(role: VoiceRole, profileId: number, handRaised: boolean) {
    return JSON.stringify({ role, profileId, handRaised });
  }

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

  /** Токен для спайк-комнаты. identity — стабильный id пользователя, name/аватар для сетки. */
  async spikeToken(input: { identity: string; name?: string; room?: string }): Promise<{
    url: string;
    token: string;
    room: string;
  }> {
    const { url, key, secret } = this.creds();
    const room = (input.room || 'gaz-spike').slice(0, 64);
    const at = new AccessToken(key, secret, {
      identity: input.identity,
      name: input.name,
      ttl: '15m',
    });
    at.addGrant({ roomJoin: true, room, canPublish: true, canSubscribe: true });
    const token = await at.toJwt();
    return { url, token, room };
  }

  /**
   * Выдача access-token в беседку (SR-36). Определяет роль, применяет гейты, апсертит присутствие,
   * а на первом токене хоста переводит `SCHEDULED → LIVE`. Токен короткоживущий (клиент рефрешит).
   */
  async roomToken(viewerId: number, activityId: number): Promise<VoiceTokenResponse> {
    const { url, key, secret } = this.creds();

    const a = await this.prisma.activity.findFirst({
      where: { AND: [{ id: activityId }, this.authorVisibleOr(viewerId)] },
      select: { id: true, kind: true, authorId: true, liveStatus: true, capacity: true },
    });
    if (!a || a.kind !== 'VOICE') throw ApiError.notFound('Беседка недоступна');
    if (a.liveStatus === 'ENDED') throw ApiError.conflict('Беседка уже завершена');

    const isHost = a.authorId === viewerId;

    const [me, existing, activeCount] = await Promise.all([
      this.prisma.profile.findUnique({ where: { id: viewerId }, select: { name: true, username: true } }),
      this.prisma.voiceParticipantState.findUnique({
        where: { activityId_profileId: { activityId, profileId: viewerId } },
        select: { role: true, handRaised: true, leftAt: true },
      }),
      this.prisma.voiceParticipantState.count({ where: { activityId, leftAt: null } }),
    ]);
    if (!me) throw ApiError.notFound('Профиль не найден');

    // Вместимость: считаем только новых слушателей (уже присутствующий переподключается свободно).
    const alreadyActive = existing != null && existing.leftAt == null;
    if (!isHost && !alreadyActive && a.capacity != null && activeCount >= a.capacity) {
      throw ApiError.conflict('В беседке нет мест');
    }

    // Роль: хост — всегда HOST; ранее повышенный до спикера сохраняет SPEAKER; иначе LISTENER.
    const role: VoiceRole = isHost ? 'HOST' : existing?.role === 'SPEAKER' ? 'SPEAKER' : 'LISTENER';
    const canPublish = role !== 'LISTENER';

    // Первый вход хоста запускает беседку (атомарно, чтобы пуш о старте ушёл ровно один раз).
    if (isHost && a.liveStatus !== 'LIVE') {
      const started = await this.prisma.activity.updateMany({
        where: { id: activityId, liveStatus: { not: 'LIVE' } },
        data: { liveStatus: 'LIVE' },
      });
      if (started.count > 0) void this.notifyRoomStarted(activityId, viewerId);
    }

    // Присутствие/роль в БД (для проекций и аналитики). handRaised сбрасываем при повышении в спикеры.
    await this.prisma.voiceParticipantState.upsert({
      where: { activityId_profileId: { activityId, profileId: viewerId } },
      create: { activityId, profileId: viewerId, role, handRaised: false },
      update: { role, leftAt: null, ...(role !== 'LISTENER' ? { handRaised: false } : {}) },
    });

    // Воронка (SR-42): считаем только НОВЫЙ вход (не рефреш токена уже присутствующего).
    if (!alreadyActive) void this.events.logVoice(viewerId, 'voice_join');

    const room = roomNameFor(activityId);
    const displayName = (me.name || me.username || 'gaz').slice(0, 64);
    // identity стабильна = один участник → одно устройство (SR-36). role кладём в metadata для клиента.
    const at = new AccessToken(key, secret, {
      identity: identityFor(viewerId),
      name: displayName,
      ttl: '15m',
      metadata: this.participantMeta(role, viewerId, false),
    });
    at.addGrant({ roomJoin: true, room, canPublish, canSubscribe: true, canPublishData: true });
    const token = await at.toJwt();

    return { url, token, room, role, canPublish };
  }

  /** Админ-действие: завершить ВСЕ беседы (закрыть LiveKit-комнаты + пометить ENDED). */
  async endAllRooms(): Promise<{ ended: number }> {
    let ended = 0;
    try {
      const client = this.roomClient();
      const rooms = await client.listRooms();
      for (const r of rooms) {
        if (activityIdFromRoom(r.name) != null) {
          try {
            await client.deleteRoom(r.name);
            ended++;
          } catch (e) {
            this.log.warn(`endAllRooms: deleteRoom ${r.name} failed: ${String(e)}`);
          }
        }
      }
    } catch (e) {
      this.log.warn(`endAllRooms: listRooms failed: ${String(e)}`);
    }
    await this.prisma.$transaction([
      this.prisma.activity.updateMany({ where: { kind: 'VOICE', liveStatus: 'LIVE' }, data: { liveStatus: 'ENDED', liveCount: 0 } }),
      this.prisma.voiceParticipantState.updateMany({ where: { leftAt: null }, data: { leftAt: new Date() } }),
    ]);
    return { ended };
  }

  /** Телеметрия соединения (мониторинг реконнектов). Best-effort, не мешает звонку. */
  async logTelemetry(
    viewerId: number,
    telegramId: number | bigint,
    activityId: number,
    input: { event: string; reason?: string; quality?: string },
  ): Promise<void> {
    try {
      await this.prisma.voiceTelemetry.create({
        data: {
          activityId,
          profileId: viewerId,
          telegramId: BigInt(telegramId),
          event: input.event.slice(0, 24),
          reason: input.reason?.slice(0, 48) || null,
          quality: input.quality?.slice(0, 16) || null,
        },
      });
    } catch {
      /* телеметрия — не критичный путь */
    }
  }

  /** Загрузить беседку с гейтом видимости; бросает 404/409 при недоступности/завершении. */
  private async loadRoom(viewerId: number, activityId: number) {
    const a = await this.prisma.activity.findFirst({
      where: { AND: [{ id: activityId }, this.authorVisibleOr(viewerId)] },
      select: { id: true, kind: true, authorId: true, liveStatus: true, speakerCapacity: true },
    });
    if (!a || a.kind !== 'VOICE') throw ApiError.notFound('Беседка недоступна');
    if (a.liveStatus === 'ENDED') throw ApiError.conflict('Беседка уже завершена');
    return a;
  }

  /** Проекция активных участников беседки (для ответов grant и детальной карточки). */
  async participants(activityId: number): Promise<VoiceParticipant[]> {
    const rows = await this.prisma.voiceParticipantState.findMany({
      where: { activityId, leftAt: null },
      select: PARTICIPANT_SELECT,
      orderBy: { joinedAt: 'asc' },
    });
    return rows.map((r) => ({
      profileId: r.profile.id,
      name: r.profile.name,
      username: r.profile.username,
      photoUrl: r.profile.photoUrl,
      role: r.role as VoiceRole,
      handRaised: r.handRaised,
    }));
  }

  /** Поднять/опустить руку (SR-35). Рука — инструмент слушателя; спикер/хост её не поднимают. */
  async raiseHand(viewerId: number, activityId: number, raised: boolean): Promise<{ ok: true }> {
    await this.loadRoom(viewerId, activityId);
    const st = await this.prisma.voiceParticipantState.findUnique({
      where: { activityId_profileId: { activityId, profileId: viewerId } },
      select: { role: true, leftAt: true },
    });
    if (!st || st.leftAt != null) throw ApiError.conflict('Ты не в беседке');
    if (raised && st.role !== 'LISTENER') throw ApiError.conflict('Руку поднимают только слушатели');

    await this.prisma.voiceParticipantState.update({
      where: { activityId_profileId: { activityId, profileId: viewerId } },
      data: { handRaised: raised },
    });
    // Проброс в LiveKit-metadata, чтобы хост увидел руку в реальном времени (без своего WS-слоя).
    await this.safeUpdateMeta(activityId, viewerId, st.role as VoiceRole, raised);
    return { ok: true };
  }

  /** Хост выдаёт/забирает право говорить (SR-35): роль в БД + LiveKit-permission + metadata. */
  async grant(hostId: number, activityId: number, input: VoiceGrantInput): Promise<VoiceParticipant[]> {
    const a = await this.loadRoom(hostId, activityId);
    if (a.authorId !== hostId) throw ApiError.forbidden('Только хост управляет спикерами');
    if (input.profileId === hostId) throw ApiError.conflict('Хост уже говорит');

    const target = await this.prisma.voiceParticipantState.findUnique({
      where: { activityId_profileId: { activityId, profileId: input.profileId } },
      select: { role: true, leftAt: true },
    });
    if (!target || target.leftAt != null) throw ApiError.notFound('Участник не в беседке');

    if (input.speaker && a.speakerCapacity != null) {
      const speakers = await this.prisma.voiceParticipantState.count({
        where: { activityId, leftAt: null, role: 'SPEAKER' },
      });
      const alreadySpeaker = target.role === 'SPEAKER';
      if (!alreadySpeaker && speakers >= a.speakerCapacity) {
        throw ApiError.conflict('Достигнут лимит спикеров');
      }
    }

    const role: VoiceRole = input.speaker ? 'SPEAKER' : 'LISTENER';
    await this.prisma.voiceParticipantState.update({
      where: { activityId_profileId: { activityId, profileId: input.profileId } },
      data: { role, handRaised: false },
    });
    // Воронка (SR-42): повышение до спикера — ключевая конверсия «слушатель→голос».
    if (input.speaker && target.role !== 'SPEAKER') void this.events.logVoice(input.profileId, 'voice_speak');

    // Повышение прав = обновление LiveKit-permission участнику (SR-35).
    try {
      const room = roomNameFor(activityId);
      await this.roomClient().updateParticipant(room, identityFor(input.profileId), {
        permission: { canPublish: input.speaker, canSubscribe: true, canPublishData: true },
        metadata: this.participantMeta(role, input.profileId, false),
      });
    } catch (e) {
      this.log.warn(`grant: updateParticipant failed act=${activityId} p=${input.profileId}: ${String(e)}`);
    }
    return this.participants(activityId);
  }

  /** Хост-модерация (SR-37/41): mute → заглушить аудио-трек, remove → выкинуть из комнаты. */
  async moderate(hostId: number, activityId: number, input: VoiceModerateInput): Promise<{ ok: true }> {
    const a = await this.loadRoom(hostId, activityId);
    if (a.authorId !== hostId) throw ApiError.forbidden('Только хост модерирует беседку');
    if (input.profileId === hostId) throw ApiError.conflict('Нельзя применить к себе');

    const room = roomNameFor(activityId);
    const identity = identityFor(input.profileId);
    const client = this.roomClient();

    if (input.action === 'remove') {
      try {
        await client.removeParticipant(room, identity);
      } catch (e) {
        this.log.warn(`moderate remove failed act=${activityId} p=${input.profileId}: ${String(e)}`);
      }
      await this.prisma.voiceParticipantState.updateMany({
        where: { activityId, profileId: input.profileId, leftAt: null },
        data: { leftAt: new Date(), handRaised: false },
      });
      return { ok: true };
    }

    // mute: глушим все опубликованные аудио-треки участника.
    try {
      const p = await client.getParticipant(room, identity);
      const audio = (p.tracks ?? []).filter((t) => t.type === TrackType.AUDIO);
      for (const t of audio) await client.mutePublishedTrack(room, identity, t.sid, true);
    } catch (e) {
      this.log.warn(`moderate mute failed act=${activityId} p=${input.profileId}: ${String(e)}`);
    }
    return { ok: true };
  }

  /** Выход из беседки (SR-39). Выход хоста завершает беседку (ENDED) и очищает присутствие. */
  async leaveSession(viewerId: number, activityId: number): Promise<void> {
    const a = await this.prisma.activity.findUnique({
      where: { id: activityId },
      select: { authorId: true, kind: true },
    });
    if (!a || a.kind !== 'VOICE') return;

    const now = new Date();
    if (a.authorId === viewerId) {
      // Хост уходит → беседка завершается, всех помечаем вышедшими; LiveKit-комнату удаляем.
      await this.prisma.$transaction([
        this.prisma.activity.update({ where: { id: activityId }, data: { liveStatus: 'ENDED', liveCount: 0 } }),
        this.prisma.voiceParticipantState.updateMany({
          where: { activityId, leftAt: null },
          data: { leftAt: now },
        }),
      ]);
      try {
        await this.roomClient().deleteRoom(roomNameFor(activityId));
      } catch (e) {
        this.log.warn(`leave(host): deleteRoom failed act=${activityId}: ${String(e)}`);
      }
      return;
    }
    await this.prisma.voiceParticipantState.updateMany({
      where: { activityId, profileId: viewerId, leftAt: null },
      data: { leftAt: now, handRaised: false },
    });
  }

  /**
   * Приёмник LiveKit-webhooks (SR-39). Подпись проверяется секретом (WebhookReceiver).
   * Синхронизирует `liveStatus`/`liveCount`/присутствие. Идемпотентно (пишем состояние, не инкременты).
   */
  async handleWebhook(rawBody: string, authHeader: string | undefined): Promise<void> {
    const { key, secret } = this.creds();
    const receiver = new WebhookReceiver(key, secret);
    let event;
    try {
      event = await receiver.receive(rawBody, authHeader);
    } catch (e) {
      // Неверная подпись/битое тело — не роняем ответ (иначе LiveKit ретраит бесконечно).
      this.log.warn(`webhook receive failed: ${String(e)}`);
      return;
    }

    const room = event.room?.name;
    const activityId = room ? activityIdFromRoom(room) : null;
    if (activityId == null) return;

    switch (event.event) {
      case 'room_started':
        await this.prisma.activity.updateMany({
          where: { id: activityId, liveStatus: { not: 'ENDED' } },
          data: { liveStatus: 'LIVE' },
        });
        break;
      case 'room_finished':
        await this.prisma.$transaction([
          this.prisma.activity.update({ where: { id: activityId }, data: { liveStatus: 'ENDED', liveCount: 0 } }),
          this.prisma.voiceParticipantState.updateMany({ where: { activityId, leftAt: null }, data: { leftAt: new Date() } }),
        ]);
        break;
      case 'participant_joined':
        await this.syncLiveCount(activityId, event.room?.numParticipants);
        break;
      case 'participant_left': {
        const pid = event.participant?.identity ? profileIdFromIdentity(event.participant.identity) : null;
        if (pid != null) {
          await this.prisma.voiceParticipantState.updateMany({
            where: { activityId, profileId: pid, leftAt: null },
            data: { leftAt: new Date() },
          });
        }
        await this.syncLiveCount(activityId, event.room?.numParticipants);
        break;
      }
      default:
        break;
    }
  }

  /**
   * Пуш о старте беседки (SR-40). Аудитория = те, кто нажал «Напомнить» (ActivityParticipant),
   * кроме самого хоста. Best-effort — не влияет на выдачу токена.
   */
  private async notifyRoomStarted(activityId: number, hostId: number): Promise<void> {
    try {
      const a = await this.prisma.activity.findUnique({ where: { id: activityId }, select: { title: true } });
      if (!a) return;
      const reminded = await this.prisma.activityParticipant.findMany({
        where: { activityId, profileId: { not: hostId } },
        select: { profile: { select: { telegramId: true } } },
      });
      const ids = reminded.map((r) => r.profile.telegramId.toString());
      await this.notifications.notifyVoiceStart(ids, a.title);
    } catch (e) {
      this.log.warn(`notifyRoomStarted failed act=${activityId}: ${String(e)}`);
    }
  }

  /** Обновить счётчик живых участников из webhook (fallback — пересчёт по БД). */
  private async syncLiveCount(activityId: number, numParticipants?: number): Promise<void> {
    const count =
      typeof numParticipants === 'number'
        ? numParticipants
        : await this.prisma.voiceParticipantState.count({ where: { activityId, leftAt: null } });
    await this.prisma.activity.updateMany({ where: { id: activityId }, data: { liveCount: count } });
  }

  /** Best-effort обновление participant-metadata в LiveKit (участник мог отключиться). */
  private async safeUpdateMeta(activityId: number, profileId: number, role: VoiceRole, handRaised: boolean) {
    try {
      await this.roomClient().updateParticipant(roomNameFor(activityId), identityFor(profileId), {
        metadata: this.participantMeta(role, profileId, handRaised),
      });
    } catch (e) {
      this.log.warn(`updateParticipant meta failed act=${activityId} p=${profileId}: ${String(e)}`);
    }
  }
}
