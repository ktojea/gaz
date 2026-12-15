import { describe, expect, it, vi } from 'vitest';
import { ModerationService } from './moderation.service';
import { ApiError } from '../common/api-error';

/**
 * Клиентская модерация (Фаза 7, ФТ-020).
 * Мок-Prisma эмулирует вызовы сервиса:
 *  - profile.findFirst (isCardAvailable) / findUnique — доступность и существование цели;
 *  - report.findFirst / create — дедуп и создание жалобы;
 *  - block.upsert / deleteMany — идемпотентный блок и снятие.
 */

async function expectApiError(promise: Promise<unknown>, code: string): Promise<void> {
  try {
    await promise;
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    expect((e as ApiError).code).toBe(code);
    return;
  }
  throw new Error('Ожидалась ошибка ApiError, но промис успешно разрешился');
}

interface ReportRow {
  id: number;
  reporterId: number;
  targetId: number;
  reason: string;
  status: 'NEW' | 'IN_REVIEW' | 'CLOSED';
}

function makeFakePrisma(opts: {
  available: number[];
  existingProfiles?: number[];
  reports?: ReportRow[];
}) {
  const reports: ReportRow[] = [...(opts.reports ?? [])];
  const blocks: any[] = [];
  let reportSeq = (reports.at(-1)?.id ?? 0) + 1;
  let blockSeq = 1;

  const reportCreateSpy = vi.fn();
  const blockUpsertSpy = vi.fn();
  const existing = opts.existingProfiles ?? opts.available;

  const prisma: any = {
    profile: {
      findFirst: async ({ where }: any) =>
        opts.available.includes(where.id) ? { id: where.id } : null,
      findUnique: async ({ where }: any) =>
        existing.includes(where.id) ? { id: where.id } : null,
    },
    report: {
      findFirst: async ({ where }: any) => {
        const statuses: string[] = where.status?.in ?? [];
        return (
          reports.find(
            (r) =>
              r.reporterId === where.reporterId &&
              r.targetId === where.targetId &&
              statuses.includes(r.status),
          ) ?? null
        );
      },
      create: async ({ data }: any) => {
        reportCreateSpy(data);
        const row: ReportRow = { id: reportSeq++, status: 'NEW', ...data };
        reports.push(row);
        return row;
      },
    },
    block: {
      upsert: async ({ where, create }: any) => {
        blockUpsertSpy(where);
        const { blockerId, targetId } = where.blockerId_targetId;
        let row = blocks.find((b) => b.blockerId === blockerId && b.targetId === targetId);
        if (!row) {
          row = { id: blockSeq++, blockerId, targetId };
          blocks.push(row);
        }
        return row;
      },
      deleteMany: async ({ where }: any) => {
        const before = blocks.length;
        for (let i = blocks.length - 1; i >= 0; i--) {
          if (blocks[i].blockerId === where.blockerId && blocks[i].targetId === where.targetId) {
            blocks.splice(i, 1);
          }
        }
        return { count: before - blocks.length };
      },
    },
  };

  return { prisma, reports, blocks, reportCreateSpy, blockUpsertSpy };
}

describe('ModerationService.report (ФТ-020)', () => {
  it('создание первой жалобы: created=true, статус NEW', async () => {
    const { prisma, reports, reportCreateSpy } = makeFakePrisma({ available: [2] });
    const svc = new ModerationService(prisma);

    const res = await svc.report(1, { targetUserId: 2, reason: 'спам' });
    expect(res.created).toBe(true);
    expect(res.report.status).toBe('NEW');
    expect(reports).toHaveLength(1);
    expect(reportCreateSpy).toHaveBeenCalledTimes(1);
  });

  it('дедуп: повтор на ту же открытую жалобу → created=false, новая не создаётся', async () => {
    const { prisma, reports, reportCreateSpy } = makeFakePrisma({
      available: [2],
      reports: [{ id: 1, reporterId: 1, targetId: 2, reason: 'первая', status: 'NEW' }],
    });
    const svc = new ModerationService(prisma);

    const res = await svc.report(1, { targetUserId: 2, reason: 'вторая' });
    expect(res.created).toBe(false);
    expect(res.report.id).toBe(1); // присоединились к существующей
    expect(reports).toHaveLength(1); // новой записи нет
    expect(reportCreateSpy).not.toHaveBeenCalled();
  });

  it('закрытая жалоба не блокирует новую: created=true', async () => {
    const { prisma, reports } = makeFakePrisma({
      available: [2],
      reports: [{ id: 1, reporterId: 1, targetId: 2, reason: 'старая', status: 'CLOSED' }],
    });
    const svc = new ModerationService(prisma);

    const res = await svc.report(1, { targetUserId: 2, reason: 'новая' });
    expect(res.created).toBe(true);
    expect(reports).toHaveLength(2);
  });

  it('404: жалоба на недоступную цель', async () => {
    const { prisma } = makeFakePrisma({ available: [] });
    const svc = new ModerationService(prisma);
    await expectApiError(svc.report(1, { targetUserId: 2, reason: 'x' }), 'not_found');
  });
});

describe('ModerationService.block / unblock (Фаза 7)', () => {
  it('идемпотентный блок: повтор не плодит дубль', async () => {
    const { prisma, blocks } = makeFakePrisma({ available: [2] });
    const svc = new ModerationService(prisma);

    await svc.block(1, 2);
    await svc.block(1, 2);
    expect(blocks.filter((b) => b.blockerId === 1 && b.targetId === 2)).toHaveLength(1);
  });

  it('422: блок самого себя', async () => {
    const { prisma } = makeFakePrisma({ available: [1] });
    const svc = new ModerationService(prisma);
    await expectApiError(svc.block(1, 1), 'validation_failed');
  });

  it('404: блок несуществующей цели', async () => {
    const { prisma } = makeFakePrisma({ available: [], existingProfiles: [] });
    const svc = new ModerationService(prisma);
    await expectApiError(svc.block(1, 99), 'not_found');
  });

  it('unblock идемпотентен: снятие несуществующего блока не падает', async () => {
    const { prisma } = makeFakePrisma({ available: [2] });
    const svc = new ModerationService(prisma);
    await expect(svc.unblock(1, 2)).resolves.toBeUndefined();
  });
});
