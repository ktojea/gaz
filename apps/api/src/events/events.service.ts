import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { VisitorsService } from '../visitors/visitors.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ProfileService } from '../profile/profile.service';

// SR-37: окно троттлинга пуша «смотрит твой профиль» на пару (автор → получатель).
const PROFILE_OPENED_THROTTLE_MS = 6 * 60 * 60 * 1000; // 6 часов

/** Разрешённые типы событий воронки (белый список — мусор не пишем). */
const ALLOWED = new Set(['open', 'onboarding_start', 'chat_click', 'time']);
/** Шаги онбординга: onb_step_1 … onb_step_10 (воронка «где отваливаются в анкете»). */
const ONB_STEP = /^onb_step_(10|[1-9])$/;
function isAllowed(type: string): boolean {
  return ALLOWED.has(type) || ONB_STEP.test(type);
}

/** Серверные события беседки (SPEC-VOICE-01 SR-42): пишутся из voice/activities-сервисов. */
export type VoiceEventType = 'voice_room_created' | 'voice_join' | 'voice_speak';
const VOICE_ALLOWED = new Set<string>(['voice_room_created', 'voice_join', 'voice_speak']);

@Injectable()
export class EventsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly visitors: VisitorsService,
    private readonly notifications: NotificationsService,
    private readonly profile: ProfileService,
  ) {}

  /** Лог события. Незнакомый тип молча игнорируем. */
  async log(
    telegramId: number,
    type: string,
    who?: { username?: string; name?: string },
    value?: number,
    target?: { handle?: string; profileId?: number },
  ): Promise<void> {
    if (!isAllowed(type)) return;
    // Для 'time' — секунды за интервал (ограничиваем, чтобы не накрутили).
    const v = typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.min(Math.round(value), 600)) : null;
    // Адресат имеет смысл только для 'chat_click' (с кем открыт чат). Хэндл нормализуем.
    const isChat = type === 'chat_click';
    const tHandle = isChat ? target?.handle?.replace(/^@/, '').slice(0, 64) || null : null;
    const tProfileId =
      isChat && typeof target?.profileId === 'number' && Number.isInteger(target.profileId) ? target.profileId : null;
    await this.prisma.event.create({
      data: {
        telegramId: BigInt(telegramId),
        type,
        username: who?.username?.slice(0, 64) || null,
        name: who?.name?.slice(0, 120) || null,
        value: type === 'time' ? v : null,
        targetUsername: tHandle,
        targetProfileId: tProfileId,
      },
    });
    // Реестр посетителей: любой заход считаем визитом, «open» — ещё и заходом в счётчик.
    await this.visitors.touch(telegramId, {
      username: who?.username,
      name: who?.name,
      source: 'app',
      open: type === 'open',
    });

    // SR-37: переход в чужой Telegram → пуш владельцу карточки «смотрит твой профиль».
    // Best-effort: сбой уведомления не должен влиять на запись события.
    if (isChat && tProfileId) {
      void this.notifyProfileOpened(telegramId, tProfileId).catch(() => {});
    }
  }

  /**
   * SR-37: уведомить владельца карточки (targetProfileId) о том, что автор
   * (actorTelegramId) перешёл в его Telegram. Условия: у автора есть активный
   * профиль; не себе; троттлинг по паре в окне PROFILE_OPENED_THROTTLE_MS.
   */
  private async notifyProfileOpened(actorTelegramId: number, targetProfileId: number): Promise<void> {
    const target = await this.prisma.profile.findUnique({
      where: { id: targetProfileId },
      select: { telegramId: true },
    });
    if (!target) return;
    if (Number(target.telegramId) === actorTelegramId) return; // себе не шлём

    // Троттлинг: если в окне уже был переход этой пары (кроме только что записанного) — молчим.
    const since = new Date(Date.now() - PROFILE_OPENED_THROTTLE_MS);
    const recent = await this.prisma.event.count({
      where: {
        type: 'chat_click',
        telegramId: BigInt(actorTelegramId),
        targetProfileId,
        createdAt: { gte: since },
      },
    });
    if (recent > 1) return; // только что созданное событие уже даёт 1

    const actorCard = await this.profile.findByTelegramIdPublic(actorTelegramId);
    if (!actorCard) return; // гость без профиля — нет карточки/диплинка

    await this.notifications.notifyProfileOpened(Number(target.telegramId), actorCard);
  }

  /**
   * Серверное событие беседки (SR-42): пишет строку в `events` по profileId (резолвит telegramId).
   * Best-effort — сбой логирования не должен ронять голосовой сценарий.
   */
  async logVoice(profileId: number, type: VoiceEventType): Promise<void> {
    if (!VOICE_ALLOWED.has(type)) return;
    try {
      const p = await this.prisma.profile.findUnique({
        where: { id: profileId },
        select: { telegramId: true, username: true, name: true },
      });
      if (!p) return;
      await this.prisma.event.create({
        data: {
          telegramId: p.telegramId,
          type,
          username: p.username?.slice(0, 64) || null,
          name: p.name?.slice(0, 120) || null,
        },
      });
    } catch {
      /* воронка — не критичный путь */
    }
  }
}
