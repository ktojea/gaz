import { describe, expect, it, vi } from 'vitest';
import { ReactionsService } from './reactions.service';
import { ApiError } from '../common/api-error';

/**
 * Реакции и мэтчи (Фаза 6, ФТ-016/ФТ-017).
 * Мок-Prisma эмулирует ровно те вызовы, что делает сервис:
 *  - profile.findFirst (внутри isCardAvailable) — доступность цели;
 *  - reaction.upsert / findUnique — идемпотентность и встречный лайк;
 *  - match.findUnique / create / update — создание мэтча и дедуп уведомлений;
 *  - profile.findUnique — telegramId участников.
 */

/** Утилита ожидания ApiError с конкретным кодом. */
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

interface ReactionRow {
  actorId: number;
  targetId: number;
  type: 'LIKE' | 'SKIP';
}

/**
 * Мок-«БД» реакций/мэтчей. available — множество доступных targetId для наблюдателя.
 * reactions — предзаданные реакции (например, встречный лайк цели).
 */
function makeFakePrisma(opts: {
  available: number[];
  reactions?: ReactionRow[];
}) {
  const reactions: ReactionRow[] = [...(opts.reactions ?? [])];
  const matches: any[] = [];
  let matchSeq = 1;

  const upsertSpy = vi.fn();
  const matchCreateSpy = vi.fn();

  const key = (a: number, t: number) => `${a}:${t}`;

  const prisma: any = {
    profile: {
      // Используется isCardAvailable: доступна, если targetId в available.
      findFirst: async ({ where }: any) => {
        return opts.available.includes(where.id) ? { id: where.id } : null;
      },
      // telegramId участников для уведомления.
      findUnique: async ({ where }: any) => ({ telegramId: BigInt(1000 + where.id) }),
    },
    reaction: {
      upsert: async ({ where, create, update }: any) => {
        upsertSpy(where);
        const k = key(where.actorId_targetId.actorId, where.actorId_targetId.targetId);
        const idx = reactions.findIndex((r) => key(r.actorId, r.targetId) === k);
        if (idx >= 0) {
          reactions[idx] = { ...reactions[idx], type: update.type };
          return reactions[idx];
        }
        const row = { actorId: create.actorId, targetId: create.targetId, type: create.type };
        reactions.push(row);
        return row;
      },
      findUnique: async ({ where }: any) => {
        const { actorId, targetId } = where.actorId_targetId;
        return reactions.find((r) => r.actorId === actorId && r.targetId === targetId) ?? null;
      },
    },
    match: {
      findUnique: async ({ where }: any) => {
        const { userAId, userBId } = where.userAId_userBId ?? {};
        if (where.id !== undefined) return matches.find((m) => m.id === where.id) ?? null;
        return matches.find((m) => m.userAId === userAId && m.userBId === userBId) ?? null;
      },
      create: async ({ data }: any) => {
        matchCreateSpy(data);
        const row = { id: matchSeq++, ...data, notifiedA: false, notifiedB: false };
        matches.push(row);
        return row;
      },
      update: async ({ where, data }: any) => {
        const row = matches.find((m) => m.id === where.id);
        Object.assign(row, data);
        return row;
      },
      findMany: async () => matches,
    },
  };

  return { prisma, reactions, matches, upsertSpy, matchCreateSpy };
}

/** Мок ProfileService: возвращает минимальную «карточку». */
function makeProfileSvc() {
  return { getByIdPublic: vi.fn(async (id: number) => ({ id, name: `user-${id}` })) } as any;
}

describe('ReactionsService (Фаза 6)', () => {
  it('404: реакция на недоступную цель (ФТ-016)', async () => {
    const { prisma } = makeFakePrisma({ available: [] }); // цель недоступна
    const notify = { notifyMatch: vi.fn() } as any;
    const svc = new ReactionsService(prisma, notify, makeProfileSvc());

    await expectApiError(svc.react(1, 2, { type: 'LIKE' }), 'not_found');
    expect(notify.notifyMatch).not.toHaveBeenCalled();
  });

  it('идемпотентность: повторный LIKE не плодит дубль (ФТ-017)', async () => {
    const { prisma, reactions } = makeFakePrisma({ available: [2] });
    const notify = { notifyMatch: vi.fn() } as any;
    const svc = new ReactionsService(prisma, notify, makeProfileSvc());

    await svc.react(1, 2, { type: 'LIKE' });
    await svc.react(1, 2, { type: 'LIKE' });

    // Только одна запись на пару (actor=1, target=2) после двух вызовов.
    expect(reactions.filter((r) => r.actorId === 1 && r.targetId === 2)).toHaveLength(1);
  });

  it('мэтч при встречном LIKE: создан match + вызван notifyMatch', async () => {
    // Цель 2 уже лайкнула наблюдателя 1.
    const { prisma, matches, matchCreateSpy } = makeFakePrisma({
      available: [2],
      reactions: [{ actorId: 2, targetId: 1, type: 'LIKE' }],
    });
    const notify = { notifyMatch: vi.fn(async () => {}) } as any;
    const profileSvc = makeProfileSvc();
    const svc = new ReactionsService(prisma, notify, profileSvc);

    const res = await svc.react(1, 2, { type: 'LIKE' });

    expect(res.match).toBe(true);
    expect(res.matchedUser).toEqual({ id: 2, name: 'user-2' });
    // Нормализация пары: userAId=1 < userBId=2.
    expect(matchCreateSpy).toHaveBeenCalledWith({ userAId: 1, userBId: 2 });
    expect(matches).toHaveLength(1);
    expect(notify.notifyMatch).toHaveBeenCalledTimes(1);
    // Флаги дедупа проставлены после отправки.
    expect(matches[0].notifiedA).toBe(true);
    expect(matches[0].notifiedB).toBe(true);
  });

  it('нормализация пары независимо от порядка (актор с бОльшим id)', async () => {
    // Наблюдатель 5 лайкает цель 3, у которой уже есть встречный лайк.
    const { prisma, matchCreateSpy } = makeFakePrisma({
      available: [3],
      reactions: [{ actorId: 3, targetId: 5, type: 'LIKE' }],
    });
    const notify = { notifyMatch: vi.fn(async () => {}) } as any;
    const svc = new ReactionsService(prisma, notify, makeProfileSvc());

    await svc.react(5, 3, { type: 'LIKE' });
    // Меньший id → userAId.
    expect(matchCreateSpy).toHaveBeenCalledWith({ userAId: 3, userBId: 5 });
  });

  it('нет мэтча при SKIP', async () => {
    const { prisma, matches } = makeFakePrisma({
      available: [2],
      reactions: [{ actorId: 2, targetId: 1, type: 'LIKE' }], // даже при встречном лайке
    });
    const notify = { notifyMatch: vi.fn() } as any;
    const svc = new ReactionsService(prisma, notify, makeProfileSvc());

    const res = await svc.react(1, 2, { type: 'SKIP' });
    expect(res.match).toBe(false);
    expect(res.matchedUser).toBeNull();
    expect(matches).toHaveLength(0);
    expect(notify.notifyMatch).not.toHaveBeenCalled();
  });

  it('нет мэтча при одностороннем LIKE', async () => {
    const { prisma, matches } = makeFakePrisma({ available: [2] }); // встречного лайка нет
    const notify = { notifyMatch: vi.fn() } as any;
    const svc = new ReactionsService(prisma, notify, makeProfileSvc());

    const res = await svc.react(1, 2, { type: 'LIKE' });
    expect(res.match).toBe(false);
    expect(res.matchedUser).toBeNull();
    expect(matches).toHaveLength(0);
    expect(notify.notifyMatch).not.toHaveBeenCalled();
  });
});
