import { z } from 'zod';

/** Категории и стадии проектов (SPEC / дизайн). */
export const ProjectCategorySchema = z.enum(['STARTUP', 'EDU', 'HACK', 'PET', 'SCI', 'OTHER']);
export type ProjectCategory = z.infer<typeof ProjectCategorySchema>;

export const ProjectStageSchema = z.enum(['IDEA', 'PROTOTYPE', 'MVP', 'LAUNCHED']);
export type ProjectStage = z.infer<typeof ProjectStageSchema>;

/** Тело создания проекта. deadline — ISO или null (набор без дедлайна). */
export const ProjectCreateSchema = z.object({
  title: z.string().trim().min(1, 'Нужно название').max(120),
  about: z.string().trim().min(1, 'Опиши проект').max(1000),
  category: ProjectCategorySchema,
  stage: ProjectStageSchema,
  roles: z.array(z.string().trim().min(1).max(40)).min(1, 'Укажи, кого ищешь').max(16),
  // Ссылка — свободный текст (github.com/…, figma.com/…): схема не обязательна.
  links: z.array(z.string().trim().min(1).max(300)).max(3).optional().default([]),
  deadline: z.string().datetime({ offset: true }).nullable().optional(),
});
export type ProjectCreateInput = z.infer<typeof ProjectCreateSchema>;

const optionalId = z
  .string()
  .optional()
  .transform((v) => (v == null ? undefined : Number(v)))
  .refine((v) => v === undefined || (Number.isInteger(v) && v > 0), 'Некорректный id');

/** Фильтры ленты проектов. */
export const ProjectListQuerySchema = z.object({
  category: ProjectCategorySchema.optional(),
  stage: ProjectStageSchema.optional(),
  role: z.string().trim().max(40).optional(),
  universityId: optionalId,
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
export type ProjectListQuery = z.infer<typeof ProjectListQuerySchema>;

/** Отклик на проект (опциональное сообщение автору). */
export const ProjectApplySchema = z.object({
  message: z.string().trim().max(500).optional(),
});
export type ProjectApplyInput = z.infer<typeof ProjectApplySchema>;

/** Закрыть/открыть набор. */
export const ProjectCloseSchema = z.object({ closed: z.boolean() });
export type ProjectCloseInput = z.infer<typeof ProjectCloseSchema>;

/** Жалоба на проект. */
export const ProjectReportSchema = z.object({
  reason: z.string().trim().min(1, 'Укажите причину').max(500),
});
export type ProjectReportInput = z.infer<typeof ProjectReportSchema>;
