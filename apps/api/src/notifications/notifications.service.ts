import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { feedbackRow } from './nudge-buttons';

/**
 * Отправка сообщений через Telegram Bot API (§7 ТЗ).
 *  - notifyMatch — уведомление обоим участникам мэтча;
 *  - notifyAdmin — алерт администратору (обращения о проблемах и пр.).
 * Отправка «мягкая»: недоставка (бот заблокирован, нет токена) логируется,
 * но не роняет запрос.
 */
@Injectable()
export class NotificationsService {
  private readonly logger = new Logger('Notifications');

  constructor(private readonly config: ConfigService) {}

  /** Низкоуровневая отправка. Возвращает {ok, error} — error = описание ошибки Telegram. */
  private async sendMessage(
    chatId: number | string,
    text: string,
    replyMarkup?: unknown,
  ): Promise<{ ok: boolean; error: string | null }> {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (!token) {
      this.logger.warn('TELEGRAM_BOT_TOKEN не задан — сообщение пропущено');
      return { ok: false, error: 'нет токена бота' };
    }
    try {
      const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { description?: string } | null;
        const desc = body?.description || ('HTTP ' + res.status);
        this.logger.warn(`sendMessage ${chatId} → ${res.status} ${desc}`);
        return { ok: false, error: humanReason(desc) };
      }
      return { ok: true, error: null };
    } catch (e) {
      this.logger.warn(`sendMessage ${chatId} не удалась: ${(e as Error).message}`);
      return { ok: false, error: 'сеть/ошибка отправки' };
    }
  }

  /** Уведомление обоим участникам взаимного лайка (Фаза 6). */
  async notifyMatch(telegramIdA: number, telegramIdB: number): Promise<void> {
    const url = this.config.get<string>('WEBAPP_URL', 'https://gaz.myzgin.tech');
    const text = '💚 Взаимная симпатия в gaz! Откройте приложение — можно писать.';
    const markup = { inline_keyboard: [[{ text: 'Открыть gaz', web_app: { url } }]] };
    await Promise.all([this.sendMessage(telegramIdA, text, markup), this.sendMessage(telegramIdB, text, markup)]);
  }

  /** Уведомление о ВХОДЯЩЕМ (одностороннем) лайке — без имени, чтобы захотелось открыть. */
  async notifyLike(telegramId: number): Promise<boolean> {
    const url = this.config.get<string>('WEBAPP_URL', 'https://gaz.myzgin.tech');
    const text = '💚 Ты кому-то приглянулся в gaz.\nЗагляни в «Симпатии» — вдруг это взаимно.';
    return (await this.sendMessage(telegramId, text, {
      inline_keyboard: [[{ text: 'Смотреть симпатии', web_app: { url } }]],
    })).ok;
  }

  /** Приветствие на /start — текст + кнопка открытия Mini App. */
  async notifyStart(chatId: number | string): Promise<boolean> {
    const url = this.config.get<string>('WEBAPP_URL', 'https://gaz.myzgin.tech');
    const text =
      'Ты в <b>gaz</b> — кампусный нетворк по делу.\n\n' +
      'За минуту собери профиль и укажи, что ищешь и чем можешь помочь. По этой паре тебя находят те, ' +
      'с кем есть смысл списаться, — и пишут прямо в Telegram.\n\n' +
      'Открывай приложение кнопкой ниже и посмотри, кто рядом.';
    return (await this.sendMessage(chatId, text, {
      inline_keyboard: [[{ text: 'Открыть gaz', web_app: { url } }]],
    })).ok;
  }

  /**
   * Пуш о старте беседки (SPEC-VOICE-01 SR-40): тем, кто нажал «Напомнить».
   * «Мягко» — недоставка отдельным адресатам не роняет остальных.
   */
  async notifyVoiceStart(telegramIds: Array<number | string>, title: string): Promise<void> {
    if (!telegramIds.length) return;
    const url = this.config.get<string>('WEBAPP_URL', 'https://gaz.myzgin.tech');
    const safe = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const text = `🎙 Беседка началась: <b>${safe}</b>\nЗаходи послушать или взять слово.`;
    const markup = { inline_keyboard: [[{ text: 'Войти в беседку', web_app: { url } }]] };
    await Promise.all(telegramIds.map((id) => this.sendMessage(id, text, markup)));
  }

  /** Ручной «дожим»/сообщение гостю: текст + кнопка открытия приложения, опционально кнопки
   *  обратной связи (Проблема / Не интересно). Возвращает {ok, error}. */
  async sendNudge(chatId: number | string, text: string, withFeedback = false): Promise<{ ok: boolean; error: string | null }> {
    const url = this.config.get<string>('WEBAPP_URL', 'https://gaz.myzgin.tech');
    const rows: unknown[] = [[{ text: 'Открыть gaz', web_app: { url } }]];
    if (withFeedback) rows.push(feedbackRow());
    return this.sendMessage(chatId, text, { inline_keyboard: rows });
  }

  /** Простое текстовое сообщение (для ответов бота на обратную связь). */
  async sendPlain(chatId: number | string, text: string): Promise<boolean> {
    return (await this.sendMessage(chatId, text)).ok;
  }

  /** Ответ на нажатие inline-кнопки (убирает «часики» у кнопки). */
  async answerCallback(callbackId: string, text?: string): Promise<void> {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (!token) return;
    try {
      await fetch(`https://api.telegram.org/bot${token}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ callback_query_id: callbackId, ...(text ? { text } : {}) }),
      });
    } catch (e) {
      this.logger.warn(`answerCallback: ${(e as Error).message}`);
    }
  }

  /** Заменить клавиатуру у отправленного сообщения (напр. показать причины «не интересно»). */
  async editMarkup(chatId: number | string, messageId: number, replyMarkup: unknown): Promise<void> {
    const token = this.config.get<string>('TELEGRAM_BOT_TOKEN', '');
    if (!token) return;
    try {
      await fetch(`https://api.telegram.org/bot${token}/editMessageReplyMarkup`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ chat_id: chatId, message_id: messageId, reply_markup: replyMarkup }),
      });
    } catch (e) {
      this.logger.warn(`editMarkup: ${(e as Error).message}`);
    }
  }

  /** Диплинк в мини-апп на карточку профиля (t.me/<bot>?startapp=u<id>) — ban-safe first-party. */
  private profileDeepLink(profileId: number): string {
    const bot = this.config.get<string>('BOT_USERNAME', 'gaz_hse_bot');
    return `https://t.me/${bot}?startapp=u${profileId}`;
  }

  /**
   * SR-35/SR-36: карточка профиля в ответ боту (определение по пересылке / поиск по нику).
   * Кнопка «Открыть профиль» ведёт диплинком в мини-апп. Только публичные поля.
   */
  async sendProfileCard(
    chatId: number | string,
    card: {
      id: number;
      name: string;
      username?: string | null;
      university?: { name?: string; abbreviation?: string | null } | null;
      direction?: { name?: string } | null;
      educationLevel?: string | null;
      course?: number | null;
      about?: string | null;
      achievements?: Array<{ title: string }>;
    },
    lead = 'Нашёл 👇 это',
  ): Promise<boolean> {
    const esc = htmlEscape;
    const uni = card.university?.abbreviation || card.university?.name || '';
    const dir = card.direction?.name || '';
    const meta = [uni, dir, card.educationLevel, card.course ? `${card.course} курс` : '']
      .filter((x): x is string => !!x)
      .map(esc)
      .join(' · ');
    const handle = card.username ? ` · @${esc(card.username)}` : '';
    const ach = (card.achievements ?? []).slice(0, 2).map((a) => `🏆 ${esc(a.title)}`).join('  ');
    const about = card.about ? `\n\n<i>${esc(card.about.slice(0, 200))}</i>` : '';
    const text =
      `${lead} <b>${esc(card.name)}</b>${handle}\n` +
      (meta ? `${meta}\n` : '') +
      (ach ? `${ach}` : '') +
      about;
    return (
      await this.sendMessage(chatId, text.trim(), {
        inline_keyboard: [[{ text: '👤 Открыть профиль', url: this.profileDeepLink(card.id) }]],
      })
    ).ok;
  }

  /**
   * SR-35 фолбэк: короткий список кандидатов (недавно открывавшие мой ТГ), когда
   * пересылка скрывает автора. Каждая кнопка — диплинк на карточку.
   */
  async sendCandidates(
    chatId: number | string,
    candidates: Array<{ id: number; name: string; username?: string | null }>,
  ): Promise<boolean> {
    if (!candidates.length) {
      return this.sendPlain(
        chatId,
        'В пересылке скрыт профиль (приватность). Пришли @ник этого человека — найду.',
      );
    }
    const rows = candidates.slice(0, 3).map((c) => [
      { text: `${c.name}${c.username ? ` · @${c.username}` : ''}`, url: this.profileDeepLink(c.id) },
    ]);
    return (
      await this.sendMessage(
        chatId,
        'В пересылке скрыт профиль (приватность 🔒). Возможно, это кто-то из недавних, кто открывал твой Telegram:',
        { inline_keyboard: rows },
      )
    ).ok;
  }

  /**
   * SR-37: пуш получателю в момент, когда кто-то перешёл в его Telegram из карточки
   * (событие chat_click). Текст гендерно-нейтральный: «{Имя} смотрит твой профиль».
   * Кнопка «Открыть профиль» — диплинк на карточку автора. Отправка best-effort.
   */
  async notifyProfileOpened(
    telegramId: number,
    actor: {
      id: number;
      name: string;
      university?: { name?: string; abbreviation?: string | null } | null;
      direction?: { name?: string } | null;
    },
  ): Promise<void> {
    const esc = htmlEscape;
    const uni = actor.university?.abbreviation || actor.university?.name || '';
    const dir = actor.direction?.name || '';
    const meta = [uni, dir].filter((x): x is string => !!x).map(esc).join(' · ');
    const text = `👀 <b>${esc(actor.name)}</b> смотрит твой профиль в gaz` + (meta ? `\n${meta}` : '');
    await this.sendMessage(telegramId, text, {
      inline_keyboard: [[{ text: '👤 Открыть профиль', url: this.profileDeepLink(actor.id) }]],
    });
  }

  /** Алерт администратору (ADMIN_CHAT_ID). Возвращает факт доставки. */
  async notifyAdmin(text: string): Promise<boolean> {
    const adminChatId = this.config.get<string>('ADMIN_CHAT_ID', '');
    if (!adminChatId) {
      this.logger.warn('ADMIN_CHAT_ID не задан — алерт админу пропущен');
      return false;
    }
    return (await this.sendMessage(adminChatId, text)).ok;
  }
}

/** Экранирование для parse_mode=HTML. */
function htmlEscape(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Короткое человекочитаемое объяснение ошибки доставки Telegram. */
function humanReason(desc: string): string {
  const d = (desc || '').toLowerCase();
  if (d.includes('chat not found')) return 'не начинал диалог с ботом';
  if (d.includes("bot can't initiate") || d.includes('bot was blocked') || d.includes('blocked by the user')) return 'бот заблокирован / нет диалога';
  if (d.includes('deactivated') || d.includes('user is deactivated')) return 'аккаунт удалён';
  if (d.includes("can't parse entities") || d.includes('parse')) return 'ошибка форматирования текста';
  return desc;
}
