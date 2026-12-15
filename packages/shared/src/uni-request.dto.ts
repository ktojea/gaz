import { z } from 'zod';

/** Заявка «не нашёл свой вуз» из онбординга. Вуз обязателен, направление — по желанию. */
export const UniRequestSchema = z.object({
  university: z.string().trim().min(2, 'Впиши название вуза').max(160),
  direction: z.string().trim().max(160).optional(),
});
export type UniRequestInput = z.infer<typeof UniRequestSchema>;
