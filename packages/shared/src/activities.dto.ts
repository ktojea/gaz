import { z } from 'zod';

/** Категории активностей (SPEC-ACT-01). */
export const ActivityCategorySchema = z.enum(['SPORT', 'STUDY', 'PARTY', 'GAMES_CULTURE', 'OTHER']);
export type ActivityCategory = z.infer<typeof ActivityCategorySchema>;

/** Тип активности: обычное событие или голосовая беседка (SPEC-VOICE-01). */
export const ActivityKindSchema = z.enum(['EVENT', 'VOICE']);
export type ActivityKind = z.infer<typeof ActivityKindSchema>;

/**
 * Тело создания активности. eventAt — ISO-строка; «не в прошлом» проверяется в сервисе.
 * Для kind=VOICE место/категория опциональны (беседка онлайн), доступен speakerCapacity.
 */
export const ActivityCreateSchema = z
  .object({
    kind: ActivityKindSchema.default('EVENT'),
    title: z.string().trim().min(1, 'Нужен заголовок').max(120),
    description: z.string().trim().max(1000).optional(),
    category: ActivityCategorySchema.optional(),
    place: z.string().trim().max(160).optional(),
    eventAt: z.string().datetime({ offset: true, message: 'Некорректная дата-время' }),
    capacity: z.number().int().min(1).max(1000).nullable().optional(),
    speakerCapacity: z.number().int().min(1).max(50).nullable().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.kind === 'EVENT') {
      if (!v.category) ctx.addIssue({ code: 'custom', path: ['category'], message: 'Выбери категорию' });
      if (!v.place || v.place.length === 0)
        ctx.addIssue({ code: 'custom', path: ['place'], message: 'Укажи место встречи' });
    }
  });
export type ActivityCreateInput = z.infer<typeof ActivityCreateSchema>;

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v == null ? undefined : Number(v)))
  .refine((v) => v === undefined || (Number.isInteger(v) && v > 0), 'Некорректный id');

/** Фильтры ленты активностей. Комбинируются по И; mine=1 → «только мой вуз». */
export const ActivityListQuerySchema = z.object({
  kind: ActivityKindSchema.optional(),
  category: ActivityCategorySchema.optional(),
  universityId: optionalId,
  campusId: optionalId,
  mine: z
    .string()
    .optional()
    .transform((v) => v === '1' || v === 'true'),
  cursor: z.string().optional(),
  limit: z
    .string()
    .optional()
    .transform((v) => (v == null ? 20 : Number(v)))
    .refine((v) => Number.isInteger(v) && v > 0 && v <= 50, 'limit 1..50'),
});
export type ActivityListQuery = z.infer<typeof ActivityListQuerySchema>;

/** Тело жалобы на активность. */
export const ActivityReportSchema = z.object({
  reason: z.string().trim().min(1, 'Укажите причину').max(500),
});
export type ActivityReportInput = z.infer<typeof ActivityReportSchema>;
