import { z } from 'zod';

/** Тело POST /reports (SPEC-API §Модерация). */
export const ReportWriteSchema = z.object({
  targetUserId: z.number().int().positive(),
  reason: z.string().trim().min(1, 'Укажите причину').max(500),
});
export type ReportWriteInput = z.infer<typeof ReportWriteSchema>;
