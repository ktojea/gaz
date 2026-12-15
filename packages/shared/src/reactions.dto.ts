import { z } from 'zod';
import { ReactionTypeSchema } from './enums';

/** Тело PUT /reactions/{targetUserId} (SPEC-API §Реакции). */
export const ReactionWriteSchema = z.object({
  type: ReactionTypeSchema,
});
export type ReactionWriteInput = z.infer<typeof ReactionWriteSchema>;
