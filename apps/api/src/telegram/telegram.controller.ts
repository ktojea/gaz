import { Body, Controller, Headers, HttpCode, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { NotificationsService } from '../notifications/notifications.service';
import { VisitorsService } from '../visitors/visitors.service';
import { ProfileService } from '../profile/profile.service';
import { ApiError } from '../common/api-error';
import { BORING_REASONS, CB_BORING, CB_PROBLEM, boringKeyboard } from '../notifications/nudge-buttons';

interface TgFrom { id?: number; username?: string; first_name?: string; last_name?: string }

// Минимальный тип входящего апдейта Telegram (сообщение + callback от inline-кнопок).
interface TgUpdate {
  message?: {
    text?: string;
    chat?: { id?: number };
    from?: TgFrom;
    // Пересылка: старое API (forward_from / forward_sender_name) и новое (forward_origin).
    forward_from?: TgFrom;
    forward_sender_name?: string;
    forward_origin?: { type?: string; sender_user?: TgFrom };
  };
  callback_query?: {
    id: string;
    data?: string;
    from?: TgFrom;
    message?: { message_id?: number; chat?: { id?: number } };
  };
}

// Валидный telegram-username: буква, далее 4–31 из [A-Za-z0-9_].
const USERNAME_RE = /^@?([a-zA-Z][a-zA-Z0-9_]{4,31})$/;

/** Вебхук Telegram: /start (приветствие), кнопки обратной связи дожима и текст-описание проблемы. */
@ApiTags('telegram')
@Controller('telegram')
export class TelegramController {
  constructor(
    private readonly config: ConfigService,
    private readonly notifications: NotificationsService,
    private readonly visitors: VisitorsService,
    private readonly profiles: ProfileService,
  ) {}

  @Post('webhook')
  @HttpCode(200)
  async webhook(
    @Headers('x-telegram-bot-api-secret-token') secret: string | undefined,
    @Body() update: TgUpdate,
  ) {
    const expected = this.config.get<string>('TELEGRAM_WEBHOOK_SECRET', '');
    if (expected && secret !== expected) return { ok: false };

    if (update?.callback_query) {
      await this.onCallback(update.callback_query);
      return { ok: true };
    }

    const msg = update?.message;
    const text = (msg?.text ?? '').trim();
    const from = msg?.from;

    if (msg?.chat?.id && text.startsWith('/start')) {
      if (from?.id != null) {
        const name = [from.first_name, from.last_name].filter(Boolean).join(' ').trim() || undefined;
        await this.visitors.touch(from.id, { username: from.username, name, source: 'bot' });
        await this.visitors.setAwaitProblem(from.id, false);
      }
      await this.notifications.notifyStart(msg.chat.id);
      return { ok: true };
    }

    // SR-35: пересланное сообщение → определить автора и отдать карточку.
    if (msg?.chat?.id && this.isForward(msg)) {
      await this.onForward(msg);
      return { ok: true };
    }

    // Текст после кнопки «Проблема» — сохраняем как описание проблемы.
    if (msg?.chat?.id && text && from?.id != null && (await this.visitors.isAwaitingProblem(from.id))) {
      const name = [from.first_name, from.last_name].filter(Boolean).join(' ').trim() || undefined;
      await this.visitors.recordFeedback({ telegramId: from.id, username: from.username, name, kind: 'problem', text });
      await this.visitors.setAwaitProblem(from.id, false);
      await this.notifications.sendPlain(msg.chat.id, 'Спасибо, передал команде. Разберёмся и напишем тебе здесь, как только починим.');
      return { ok: true };
    }

    // SR-36: одиночный @ник → поиск профиля в gaz.
    if (msg?.chat?.id && USERNAME_RE.test(text)) {
      await this.onUsernameSearch(msg.chat.id, text);
      return { ok: true };
    }

    return { ok: true };
  }

  /** Есть ли в сообщении признак пересылки (любой из вариантов API). */
  private isForward(msg: NonNullable<TgUpdate['message']>): boolean {
    return !!(msg.forward_from || msg.forward_sender_name || msg.forward_origin);
  }

  /** SR-35: определение автора пересланного сообщения (+ фолбэк при скрытой приватности). */
  private async onForward(msg: NonNullable<TgUpdate['message']>) {
    const chatId = msg.chat!.id!;
    const authorId = msg.forward_from?.id ?? msg.forward_origin?.sender_user?.id;

    if (authorId != null) {
      const card = await this.profiles.findByTelegramIdPublic(authorId);
      if (card) {
        await this.notifications.sendProfileCard(chatId, card, 'Нашёл 👇 это');
      } else {
        await this.notifications.sendPlain(chatId, 'Этот аккаунт пока не зарегистрирован в gaz.');
      }
      return;
    }

    // Автор скрыт приватностью пересылок → короткий список недавних, кто открывал мой ТГ.
    const receiverId = msg.from?.id != null ? await this.profiles.findIdByTelegramId(msg.from.id) : null;
    const candidates = receiverId ? await this.profiles.recentOpenerCandidates(receiverId, 3) : [];
    await this.notifications.sendCandidates(chatId, candidates);
  }

  /** SR-36: поиск по @нику из сообщения боту. */
  private async onUsernameSearch(chatId: number, text: string) {
    const m = USERNAME_RE.exec(text);
    const username = m?.[1] ?? text.replace(/^@/, '');
    try {
      const card = await this.profiles.findByUsernamePublic(username);
      await this.notifications.sendProfileCard(chatId, card, 'Нашёл 👇 это');
    } catch (e) {
      if (e instanceof ApiError) {
        await this.notifications.sendPlain(chatId, `Не нашёл в gaz пользователя @${username}.`);
      } else {
        throw e;
      }
    }
  }

  /** Обработка нажатий inline-кнопок в сообщении-дожиме. */
  private async onCallback(cq: NonNullable<TgUpdate['callback_query']>) {
    const data = cq.data ?? '';
    const from = cq.from;
    const chatId = cq.message?.chat?.id;
    const messageId = cq.message?.message_id;
    const name = [from?.first_name, from?.last_name].filter(Boolean).join(' ').trim() || undefined;

    if (data === CB_PROBLEM) {
      if (from?.id != null) await this.visitors.setAwaitProblem(from.id, true);
      await this.notifications.answerCallback(cq.id, 'Напиши, что не так 👇');
      if (chatId != null && messageId != null) await this.notifications.editMarkup(chatId, messageId, { inline_keyboard: [] });
      if (chatId != null) await this.notifications.sendPlain(chatId, 'Напиши в двух словах, что пошло не так — прямо ответом сюда. Прочитаю лично.');
      return;
    }

    if (data === CB_BORING) {
      await this.notifications.answerCallback(cq.id);
      if (chatId != null && messageId != null) await this.notifications.editMarkup(chatId, messageId, { inline_keyboard: boringKeyboard() });
      return;
    }

    const reason = BORING_REASONS.find((r) => r.data === data);
    if (reason) {
      if (from?.id != null) await this.visitors.recordFeedback({ telegramId: from.id, username: from.username, name, kind: 'boring', reason: reason.label });
      await this.notifications.answerCallback(cq.id, 'Спасибо за ответ!');
      if (chatId != null && messageId != null) await this.notifications.editMarkup(chatId, messageId, { inline_keyboard: [] });
      if (chatId != null) await this.notifications.sendPlain(chatId, 'Спасибо, учтём. Если передумаешь — gaz на месте.');
      return;
    }

    await this.notifications.answerCallback(cq.id);
  }
}
