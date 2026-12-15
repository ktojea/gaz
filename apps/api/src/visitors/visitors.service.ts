import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

/** Реестр всех, кто зашёл (бот/мини-апка), даже без профиля. */
@Injectable()
export class VisitorsService {
  private readonly logger = new Logger('Visitors');

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Отметить визит: апсерт по telegramId. Обновляет хэндл/имя (если пришли),
   * двигает lastSeen, при open — инкремент счётчика заходов. Fire-and-forget-friendly:
   * ошибки только логируем, чтобы не ломать основной запрос.
   */
  async touch(
    telegramId: number,
    opts: { username?: string; name?: string; source: 'app' | 'bot'; open?: boolean },
  ): Promise<void> {
    const tid = BigInt(telegramId);
    const username = opts.username?.slice(0, 64) || null;
    const name = opts.name?.slice(0, 120) || null;
    try {
      await this.prisma.visitor.upsert({
        where: { telegramId: tid },
        create: {
          telegramId: tid,
          username,
          name,
          source: opts.source,
          opens: opts.open ? 1 : 0,
        },
        update: {
          // Не затираем существующий хэндл пустым значением.
          ...(username != null ? { username } : {}),
          ...(name != null ? { name } : {}),
          lastSeen: new Date(),
          ...(opts.open ? { opens: { increment: 1 } } : {}),
        },
      });
    } catch (e) {
      this.logger.warn(`Не удалось записать visitor: ${(e as Error).message}`);
    }
  }

  /** Поставить/снять флаг «ждём от пользователя описание проблемы». */
  async setAwaitProblem(telegramId: number, value: boolean): Promise<void> {
    try {
      await this.prisma.visitor.update({ where: { telegramId: BigInt(telegramId) }, data: { awaitProblem: value } });
    } catch {
      /* нет такого visitor — игнорируем */
    }
  }

  /** Ждём ли сейчас от пользователя описание проблемы. */
  async isAwaitingProblem(telegramId: number): Promise<boolean> {
    const v = await this.prisma.visitor
      .findUnique({ where: { telegramId: BigInt(telegramId) }, select: { awaitProblem: true } })
      .catch(() => null);
    return !!v?.awaitProblem;
  }

  /** Запись обратной связи по кнопкам дожима (проблема / не интересно). */
  async recordFeedback(opts: {
    telegramId: number;
    username?: string;
    name?: string;
    kind: 'problem' | 'boring';
    reason?: string;
    text?: string;
  }): Promise<void> {
    try {
      await this.prisma.nudgeFeedback.create({
        data: {
          telegramId: BigInt(opts.telegramId),
          username: opts.username?.slice(0, 64) || null,
          name: opts.name?.slice(0, 120) || null,
          kind: opts.kind,
          reason: opts.reason?.slice(0, 120) || null,
          text: opts.text?.slice(0, 1000) || null,
        },
      });
    } catch (e) {
      this.logger.warn(`Не удалось записать nudge_feedback: ${(e as Error).message}`);
    }
  }
}
