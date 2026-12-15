import { HttpException } from '@nestjs/common';
import type { ApiErrorCode } from '@gaz/shared';

const STATUS_BY_CODE: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  forbidden: 403,
  onboarding_required: 403,
  banned: 403,
  not_found: 404,
  validation_failed: 422,
  conflict: 409,
};

/**
 * Единая ошибка API (SPEC-API §«Общая модель ошибок»).
 * Сериализуется фильтром в { error: { code, message, fields } }.
 */
export class ApiError extends HttpException {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super({ code, message, fields }, STATUS_BY_CODE[code]);
  }

  static unauthorized(message = 'Требуется авторизация Telegram') {
    return new ApiError('unauthorized', message);
  }
  static onboardingRequired(message = 'Завершите онбординг') {
    return new ApiError('onboarding_required', message);
  }
  static banned(message = 'Профиль заблокирован') {
    return new ApiError('banned', message);
  }
  static forbidden(message = 'Действие запрещено') {
    return new ApiError('forbidden', message);
  }
  static notFound(message = 'Не найдено') {
    return new ApiError('not_found', message);
  }
  static conflict(message = 'Конфликт состояния') {
    return new ApiError('conflict', message);
  }
  static validation(message = 'Ошибка валидации', fields?: Record<string, string>) {
    return new ApiError('validation_failed', message, fields);
  }
}
