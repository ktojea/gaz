import { z } from 'zod';
import { CourseSchema, EducationLevelSchema, GenderSchema, JobStatusSchema } from './enums';

/**
 * Тело создания/обновления профиля. Зеркалит инварианты SPEC-DATA-01
 * (ФТ-006–ФТ-010): все id — из справочников; направление/кампус проверяются
 * на принадлежность вузу в сервисе (нужен доступ к БД).
 */
export const ProfileWriteSchema = z.object({
  name: z.string().trim().min(1, 'Имя обязательно').max(120),
  universityId: z.number().int().positive(),
  directionId: z.number().int().positive(),
  campusId: z.number().int().positive().nullable().optional(),
  // course (год обучения) больше не собирается в UI — оставлен опциональным для совместимости.
  course: CourseSchema.optional(),
  // educationLevel (уровень) — обязателен: продукт заменил им «1–6 курс».
  educationLevel: EducationLevelSchema,
  // Пол — опционален на уровне API (существующие профили без пола можно патчить);
  // в онбординге собирается обязательно (гейт на клиенте).
  gender: GenderSchema.optional(),
  // Возраст — необязательный. Разумные границы, чтобы отсечь мусор.
  age: z.number().int().min(14, 'Возраст от 14').max(100, 'Возраст до 100').optional(),
  interestIds: z.array(z.number().int().positive()).min(1, 'Минимум 1 интерес').max(8, 'Не более 8 интересов'),
  skillIds: z.array(z.number().int().positive()).max(10, 'Не более 10 навыков').optional().default([]),
  lookingForIds: z.array(z.number().int().positive()).min(1, 'Укажите хотя бы одно «что ищу»'),
  canHelpIds: z.array(z.number().int().positive()).optional().default([]),
  about: z.string().trim().min(1, '«О себе» обязательно').max(300),
  workingOn: z.string().trim().max(120).optional(),
  // «Работа / статус» + компания — свободные подписи (одиночный выбор в UI).
  jobStatus: JobStatusSchema.optional(),
  company: z.string().trim().max(120).optional(),
  // Ссылки — свободный текст (без проверки формата URL): не мешаем вводить «github.com/ты»,
  // t.me/ник и т.п. Ограничиваем только длину и количество.
  links: z.array(z.string().trim().min(1).max(300)).max(3, 'Не более 3 ссылок').optional().default([]),
});
export type ProfileWriteInput = z.infer<typeof ProfileWriteSchema>;

/** PATCH — то же, но все поля опциональны. */
export const ProfilePatchSchema = ProfileWriteSchema.partial();
export type ProfilePatchInput = z.infer<typeof ProfilePatchSchema>;
