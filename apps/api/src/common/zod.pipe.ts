import { PipeTransform } from '@nestjs/common';
import { z, type ZodTypeAny } from 'zod';
import { ApiError } from './api-error';

/**
 * Валидация тела/query по zod-схеме из @gaz/shared.
 * Ошибки → 422 с полем `fields` (SPEC-API §Общая модель ошибок).
 * Использование: @Body(new ZodPipe(ProfileWriteSchema)).
 */
export class ZodPipe<T extends ZodTypeAny> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): z.infer<T> {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      const fields: Record<string, string> = {};
      for (const issue of result.error.issues) {
        fields[issue.path.join('.') || '_'] = issue.message;
      }
      // Причину кладём прямо в message — чтобы её видел даже старый клиент,
      // который показывает только текст ошибки (а не разбор по полям).
      const reasons = Array.from(new Set(Object.values(fields))).filter(Boolean);
      const message = reasons.length ? reasons.join('. ') : 'Проверьте заполнение полей';
      throw ApiError.validation(message.slice(0, 300), fields);
    }
    return result.data;
  }
}
