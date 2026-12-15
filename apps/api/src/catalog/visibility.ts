import type { Prisma, PrismaClient } from '@prisma/client';

/**
 * Предикат исключений каталога (ФТ-016) — единая точка правды видимости профилей.
 *
 * Переиспользуется всеми модулями, отдающими чужие профили:
 *  - Фаза 5 (catalog): список, свайпы, карточка по id;
 *  - Фаза 6 (reactions): нельзя лайкнуть/пропустить недоступную цель → 404;
 *  - Фаза 7 (moderation): блок сразу влияет на видимость обеих сторон.
 *
 * Правила исключения цели из выдачи для наблюдателя `viewerId`:
 *  1) сам наблюдатель (id === viewerId) — свою карточку в каталоге не показываем;
 *  2) status ∈ {HIDDEN, BANNED} — мягко скрытые и забаненные невидимы;
 *  3) наличие блока в ЛЮБОМ направлении между наблюдателем и целью
 *     (я заблокировал цель ИЛИ цель заблокировала меня) — взаимное скрытие (ФТ-020).
 *
 * Свежесть реакций (уже отреагированные цели в свайпах) сюда НЕ входит —
 * это отдельная забота режима свайпов, см. `alreadyReactedTargetIds`.
 */

/** Тип, покрывающий как PrismaService, так и PrismaClient / транзакционный клиент. */
type PrismaLike = PrismaClient | Prisma.TransactionClient;

/**
 * Строит фрагмент `where` для запроса профилей (`prisma.profile.findMany`),
 * исключающий недоступные наблюдателю цели по правилам 1–3.
 *
 * Возвращаемый объект комбинируется с прочими фильтрами через И
 * (просто разложите его в `where` рядом с фильтрами списка).
 *
 * @param viewerId id профиля-наблюдателя.
 */
export function visibilityWhere(viewerId: number): Prisma.ProfileWhereInput {
  return {
    // (1) исключить самого себя
    id: { not: viewerId },
    // (2) только «живые» профили — не HIDDEN и не BANNED
    status: { notIn: ['HIDDEN', 'BANNED'] },
    // (3) нет блока ни в одну сторону между наблюдателем и целью.
    //     цель.blocksAgainst — блоки, где target = цель (кто-то заблокировал цель):
    //       исключаем, если это сделал наблюдатель;
    //     цель.blocksMade    — блоки, поставленные целью:
    //       исключаем, если цель заблокировала наблюдателя.
    blocksAgainst: { none: { blockerId: viewerId } },
    blocksMade: { none: { targetId: viewerId } },
  };
}

/**
 * Проверяет доступность ОДНОЙ цели наблюдателю по тем же правилам 1–3.
 * Применяется для карточки по id (недоступна → 404) и в фазах 6/7
 * перед действиями над целью (реакция/жалоба/блок → 404 при недоступности).
 *
 * @returns true, если цель видима наблюдателю; false — если исключена
 *          (это сам наблюдатель, скрытый/забаненный профиль,
 *           заблокированный в любую сторону, либо профиль не существует).
 */
export async function isCardAvailable(
  prisma: PrismaLike,
  viewerId: number,
  targetId: number,
): Promise<boolean> {
  // Реакция на себя / карточка себя через каталог недоступны (правило 1).
  if (viewerId === targetId) return false;

  // Один запрос: профиль существует, «живой» и без блока в любую сторону.
  // ВАЖНО: visibilityWhere возвращает { id: { not: viewerId }, ... }; его спред
  // затирал бы наш конкретный `id: targetId`, из-за чего фильтр по цели терялся
  // (findFirst вернул бы любой доступный профиль, а не именно targetId).
  // Правило (1) здесь уже покрыто ранним возвратом при viewerId === targetId,
  // поэтому отбрасываем `id` из visibilityWhere и оставляем точный targetId.
  const { id: _selfExclusion, ...visibilityRest } = visibilityWhere(viewerId);
  const found = await prisma.profile.findFirst({
    where: {
      id: targetId,
      ...visibilityRest,
    },
    select: { id: true },
  });

  return found !== null;
}
