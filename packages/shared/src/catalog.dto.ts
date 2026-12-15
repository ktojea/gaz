import { z } from 'zod';
import { CourseSchema, EducationLevelSchema } from './enums';

/** Приведение `a,b,c` или повторяющихся query-параметров к массиву чисел. */
const numberIds = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    if (v == null) return undefined;
    const parts = Array.isArray(v) ? v : v.split(',');
    return parts
      .map((s) => Number(s))
      .filter((n) => Number.isInteger(n) && n > 0);
  });

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v == null ? undefined : Number(v)))
  .refine((v) => v === undefined || (Number.isInteger(v) && v > 0), 'Некорректный id');

/** Приведение `a,b` или повторяющихся query-параметров к массиву непустых строк. */
const stringList = z
  .union([z.string(), z.array(z.string())])
  .optional()
  .transform((v) => {
    if (v == null) return undefined;
    const parts = Array.isArray(v) ? v : v.split(',');
    return parts.map((s) => s.trim()).filter(Boolean);
  });

/** Фильтры режима списка (ФТ-019, SPEC-API §Каталог). Комбинируются по И.
 *  Скалярные фасеты — мультивыбор через …Ids (одиночные …Id оставлены для совместимости). */
export const CatalogListQuerySchema = z.object({
  universityId: optionalId,
  directionId: optionalId,
  campusId: optionalId,
  universityIds: numberIds,
  directionIds: numberIds,
  campusIds: numberIds,
  course: CourseSchema.optional(),
  educationLevel: EducationLevelSchema.optional(),
  educationLevels: stringList,
  interestIds: numberIds,
  skillIds: numberIds,
  lookingForIds: numberIds,
  canHelpIds: numberIds,
  q: z.string().trim().max(100).optional(),
  cursor: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v == null ? 20 : Number(v)))
    .refine((v) => Number.isInteger(v) && v > 0 && v <= 50, 'limit 1..50'),
});
export type CatalogListQuery = z.infer<typeof CatalogListQuerySchema>;

export const SwipeQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v == null ? 10 : Number(v)))
    .refine((v) => Number.isInteger(v) && v > 0 && v <= 30, 'limit 1..30'),
});
export type SwipeQuery = z.infer<typeof SwipeQuerySchema>;
