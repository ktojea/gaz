import { Injectable, Logger } from '@nestjs/common';
import type { UniRequestInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { TelegramIdentity } from '../auth/auth-context';

/** Заявки «не нашёл свой вуз» из онбординга: сохраняем + алертим админу; по «готово» — уведомляем пользователя. */
@Injectable()
export class UniRequestService {
  private readonly logger = new Logger('UniRequest');

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async create(tg: TelegramIdentity, input: UniRequestInput) {
    const name = [tg.firstName, tg.lastName].filter(Boolean).join(' ').trim() || null;
    await this.prisma.uniRequest
      .create({
        data: {
          telegramId: BigInt(tg.id),
          username: tg.username?.slice(0, 64) || null,
          name,
          university: input.university,
          direction: input.direction || null,
        },
      })
      .catch((e) => this.logger.warn(`Не удалось записать uni_request: ${(e as Error).message}`));

    const who = tg.username ? '@' + tg.username : 'tg:' + tg.id;
    await this.notifications.notifyAdmin(
      '🏫 Заявка на вуз от ' + who + ':\n«' + input.university + '»' + (input.direction ? '\nНаправление: ' + input.direction : ''),
    );
    return { ok: true };
  }

  /** Список заявок для админки (новые сверху). */
  async list(limit = 100) {
    const take = Math.min(Math.max(limit, 1), 300);
    const rows = await this.prisma.uniRequest.findMany({
      orderBy: { id: 'desc' },
      take,
      select: { id: true, telegramId: true, username: true, name: true, university: true, direction: true, done: true, doneAt: true, createdAt: true },
    });
    const openCount = await this.prisma.uniRequest.count({ where: { done: false } });
    return {
      openCount,
      items: rows.map((r) => ({
        id: r.id,
        telegramId: r.telegramId.toString(),
        username: r.username,
        name: r.name,
        university: r.university,
        direction: r.direction,
        done: r.done,
        doneAt: r.doneAt ? r.doneAt.toISOString() : null,
        at: r.createdAt.toISOString(),
      })),
    };
  }

  /** Отметить заявку выполненной + уведомить пользователя, что вуз добавлен. */
  async markDone(id: number): Promise<{ ok: boolean; sent: boolean }> {
    const req = await this.prisma.uniRequest.findUnique({ where: { id } });
    if (!req) return { ok: false, sent: false };
    const sent = await this.notifications.sendNudge(
      req.telegramId.toString(),
      'Готово! Мы добавили твой вуз «' + req.university + '» в gaz — открой приложение и выбери его в анкете.',
    );
    await this.prisma.uniRequest.update({ where: { id }, data: { done: true, doneAt: new Date() } }).catch(() => undefined);
    return { ok: true, sent: sent.ok };
  }
}
