import { Injectable } from '@nestjs/common';
import type { ReportWriteInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';
import { isCardAvailable } from '../catalog/visibility';

/**
 * Клиентская модерация (SR-20, Фаза 7).
 *
 *  - reports: дедуп (ФТ-020) — повтор того же reporter→target в открытом статусе
 *    (NEW | IN_REVIEW) присоединяется к существующей жалобе (created=false, 200),
 *    первичная создаётся со статусом NEW (created=true, 201); цель недоступна → 404;
 *  - blocks: идемпотентный upsert по (blocker, target); НЕ используем isCardAvailable,
 *    иначе повторный блок ловил бы 404 (уже взаимно скрыты). Проверяем лишь
 *    существование цели и запрет блока самого себя;
 *  - unblock: снятие блока, идемпотентно (204 в любом случае).
 */
@Injectable()
export class ModerationService {
  constructor(private readonly prisma: PrismaService) {}

  async report(reporterId: number, input: ReportWriteInput) {
    const targetId = input.targetUserId;

    // (ФТ-016) недоступная цель — 404 (сам себя / HIDDEN / BANNED / блок / нет профиля).
    if (!(await isCardAvailable(this.prisma, reporterId, targetId))) {
      throw ApiError.notFound('Профиль недоступен');
    }

    // (ФТ-020) дедуп: открытая жалоба того же reporter на ту же цель → присоединяем.
    const existing = await this.prisma.report.findFirst({
      where: {
        reporterId,
        targetId,
        status: { in: ['NEW', 'IN_REVIEW'] },
      },
      orderBy: { createdAt: 'desc' },
    });
    if (existing) {
      return { created: false, report: existing };
    }

    // Первичная жалоба — статус NEW по умолчанию схемы.
    const report = await this.prisma.report.create({
      data: { reporterId, targetId, reason: input.reason },
    });
    return { created: true, report };
  }

  async block(blockerId: number, targetUserId: number) {
    // Блок самого себя бессмысленен — 422.
    if (blockerId === targetUserId) {
      throw ApiError.validation('Нельзя заблокировать самого себя');
    }

    // Цель должна существовать; иначе 404. (Статус/взаимный блок здесь не важны —
    // блок должен оставаться идемпотентным, а не превращаться в 404.)
    const target = await this.prisma.profile.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });
    if (!target) throw ApiError.notFound('Профиль не найден');

    // Идемпотентный upsert по уникальной паре (blockerId, targetId).
    const record = await this.prisma.block.upsert({
      where: { blockerId_targetId: { blockerId, targetId: targetUserId } },
      create: { blockerId, targetId: targetUserId },
      update: {},
    });
    return { blocked: true, blockId: record.id };
  }

  async unblock(blockerId: number, targetUserId: number): Promise<void> {
    // Идемпотентно: если блока нет — тихо ничего не делаем (контроллер отдаёт 204).
    await this.prisma.block.deleteMany({
      where: { blockerId, targetId: targetUserId },
    });
  }
}
