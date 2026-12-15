import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import type { AuthContext } from '../auth/auth-context';

/**
 * Обращения «Сообщить о проблеме». Сохраняет обращение и шлёт алерт админу
 * в Telegram (текст + от кого). SLA-обещание (≤24ч) — копия на клиенте.
 */
@Injectable()
export class FeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  async submit(auth: AuthContext, message: string) {
    const t = auth.telegram;
    const displayName = t.firstName
      ? `${t.firstName}${t.lastName ? ' ' + t.lastName : ''}`
      : t.username ?? `id ${t.id}`;

    const record = await this.prisma.feedback.create({
      data: {
        reporterProfileId: auth.profileId ?? null,
        reporterTelegramId: BigInt(t.id),
        reporterName: displayName,
        reporterUsername: t.username ?? null,
        message,
      },
      select: { id: true, createdAt: true },
    });

    // Алерт админу: текст + от кого (имя, @username, tg id).
    const who = [displayName, t.username ? '@' + t.username : null, `tg id ${t.id}`]
      .filter(Boolean)
      .join(' · ');
    const escaped = message.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    await this.notifications.notifyAdmin(
      `🛠 <b>Обращение о проблеме в gaz</b> #${record.id}\n` +
        `От: ${who}\n\n${escaped}`,
    );

    return { ok: true, id: record.id };
  }
}
