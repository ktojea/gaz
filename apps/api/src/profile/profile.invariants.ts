/**
 * Чистая проверка инвариантов справочников профиля (SPEC-DATA-01 §Ключевые
 * инварианты, ФТ-007..ФТ-010). Отделена от БД: принимает уже собранный
 * «снимок» ссылок и возвращает карту нарушений `fields` (или null, если ок).
 * Такое разделение делает логику тестируемой без мока Prisma.
 */

/** Минимально нужное про запись справочника: наличие и активность. */
export interface RefRow {
  id: number;
  isActive: boolean;
}

/** Запись справочника, привязанного к вузу (направление/кампус). */
export interface RefRowWithUniversity extends RefRow {
  universityId: number;
}

/** Снимок ссылок профиля + результаты выборки соответствующих записей из БД. */
export interface ReferenceSnapshot {
  universityId: number;
  directionId: number;
  campusId: number | null;
  interestIds: number[];
  skillIds: number[];
  lookingForIds: number[];
  canHelpIds: number[];

  university: RefRow | null;
  direction: RefRowWithUniversity | null;
  campus: RefRowWithUniversity | null;
  interests: RefRow[];
  skills: RefRow[];
  lookingFor: RefRow[];
  canHelp: RefRow[];
}

/** Все ли запрошенные id найдены и активны в выбранных строках. */
function allActive(requested: number[], rows: RefRow[]): boolean {
  if (requested.length === 0) return true;
  const activeIds = new Set(rows.filter((r) => r.isActive).map((r) => r.id));
  return requested.every((id) => activeIds.has(id));
}

/**
 * Возвращает карту `{ поле: причина }` при нарушении инвариантов либо `null`,
 * если всё корректно. Имя поля совпадает с именем списка в теле запроса.
 */
export function checkReferenceInvariants(s: ReferenceSnapshot): Record<string, string> | null {
  const fields: Record<string, string> = {};

  // Вуз: существует и активен.
  if (!s.university || !s.university.isActive) {
    fields.universityId = 'Вуз не найден или скрыт';
  }

  // Направление: существует, активно и принадлежит выбранному вузу (ФТ-007).
  if (!s.direction || !s.direction.isActive) {
    fields.directionId = 'Направление не найдено или скрыто';
  } else if (s.direction.universityId !== s.universityId) {
    fields.directionId = 'Направление не принадлежит выбранному вузу';
  }

  // Кампус (опционален): если задан — активен и принадлежит вузу (ФТ-007).
  if (s.campusId != null) {
    if (!s.campus || !s.campus.isActive) {
      fields.campusId = 'Кампус не найден или скрыт';
    } else if (s.campus.universityId !== s.universityId) {
      fields.campusId = 'Кампус не принадлежит выбранному вузу';
    }
  }

  // Наборы тегов: все id существуют и активны.
  if (!allActive(s.interestIds, s.interests)) {
    fields.interestIds = 'Есть несуществующий или скрытый интерес';
  }
  if (!allActive(s.skillIds, s.skills)) {
    fields.skillIds = 'Есть несуществующий или скрытый навык';
  }
  if (!allActive(s.lookingForIds, s.lookingFor)) {
    fields.lookingForIds = 'Есть несуществующее или скрытое значение «что ищу»';
  }
  if (!allActive(s.canHelpIds, s.canHelp)) {
    fields.canHelpIds = 'Есть несуществующее или скрытое значение «чем могу помочь»';
  }

  return Object.keys(fields).length > 0 ? fields : null;
}
