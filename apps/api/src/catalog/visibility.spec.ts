import { describe, expect, it } from 'vitest';
import { visibilityWhere, isCardAvailable } from './visibility';

/**
 * Предикат исключений каталога (ФТ-016).
 * Проверяем: (а) структуру where-фрагмента для списков/свайпов;
 * (б) поведение isCardAvailable на мок-данных — позитив и все негативы.
 */

// ─── (а) where-фрагмент ───────────────────────────────────────────────────

describe('visibilityWhere', () => {
  it('исключает себя, HIDDEN/BANNED и блок в обе стороны', () => {
    const w = visibilityWhere(7);

    // (1) не сам наблюдатель
    expect(w.id).toEqual({ not: 7 });
    // (2) не скрытый и не забаненный
    expect(w.status).toEqual({ notIn: ['HIDDEN', 'BANNED'] });
    // (3) нет блока ни в одну сторону
    expect(w.blocksAgainst).toEqual({ none: { blockerId: 7 } });
    expect(w.blocksMade).toEqual({ none: { targetId: 7 } });
  });
});

// ─── (б) isCardAvailable на мок-данных ────────────────────────────────────

/** Профиль-фикстура для мок-«БД». */
interface FakeProfile {
  id: number;
  status: 'ACTIVE' | 'HIDDEN' | 'BANNED';
  /** id тех, кого этот профиль заблокировал (исходящие блоки). */
  blocked: number[];
}

/**
 * Мок PrismaClient: реализует ровно тот путь запроса, что зовёт isCardAvailable —
 * profile.findFirst({ where: { id, ...visibilityWhere(viewerId) } }).
 * Интерпретируем where против набора профилей и их блоков.
 */
function makeFakePrisma(profiles: FakeProfile[]) {
  const byId = new Map(profiles.map((p) => [p.id, p]));

  return {
    profile: {
      findFirst: async ({ where }: any) => {
        const target = byId.get(where.id);
        if (!target) return null;

        // isCardAvailable кладёт точный id цели в where.id, а исключение себя и
        // блоки — через blocksAgainst/blocksMade. viewerId восстанавливаем оттуда.
        const viewerId: number = where.blocksAgainst?.none?.blockerId ?? where.blocksMade?.none?.targetId;

        // (2) status ∈ notIn → исключить
        const notIn: string[] = where.status?.notIn ?? [];
        if (notIn.includes(target.status)) return null;

        // (3a) наблюдатель заблокировал цель
        const viewer = byId.get(viewerId);
        if (viewer?.blocked.includes(target.id)) return null;
        // (3b) цель заблокировала наблюдателя
        if (target.blocked.includes(viewerId)) return null;

        return { id: target.id };
      },
    },
  } as any;
}

describe('isCardAvailable (ФТ-016)', () => {
  // Наблюдатель — id=1, он заблокировал профиль 6.
  const world: FakeProfile[] = [
    { id: 1, status: 'ACTIVE', blocked: [6] },
    { id: 2, status: 'ACTIVE', blocked: [] }, // доступная цель
    { id: 3, status: 'HIDDEN', blocked: [] }, // скрытая
    { id: 4, status: 'BANNED', blocked: [] }, // забаненная
    { id: 5, status: 'ACTIVE', blocked: [1] }, // цель заблокировала наблюдателя
    { id: 6, status: 'ACTIVE', blocked: [] }, // наблюдатель заблокировал её
  ];
  const db = makeFakePrisma(world);

  it('позитив: активная незаблокированная цель доступна', async () => {
    expect(await isCardAvailable(db, 1, 2)).toBe(true);
  });

  it('негатив: сам наблюдатель недоступен (без запроса в БД)', async () => {
    expect(await isCardAvailable(db, 1, 1)).toBe(false);
  });

  it('негатив: скрытый профиль (HIDDEN) недоступен', async () => {
    expect(await isCardAvailable(db, 1, 3)).toBe(false);
  });

  it('негатив: забаненный профиль (BANNED) недоступен', async () => {
    expect(await isCardAvailable(db, 1, 4)).toBe(false);
  });

  it('негатив: цель заблокировала наблюдателя → недоступна', async () => {
    expect(await isCardAvailable(db, 1, 5)).toBe(false);
  });

  it('негатив: наблюдатель заблокировал цель → недоступна', async () => {
    expect(await isCardAvailable(db, 1, 6)).toBe(false);
  });

  it('негатив: несуществующий профиль недоступен', async () => {
    expect(await isCardAvailable(db, 1, 999)).toBe(false);
  });
});
