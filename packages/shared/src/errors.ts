/** Машинные коды ошибок — единая модель (SPEC-API §«Общая модель ошибок»). */
export type ApiErrorCode =
  | 'unauthorized'
  | 'forbidden'
  | 'onboarding_required'
  | 'banned'
  | 'not_found'
  | 'validation_failed'
  | 'conflict';

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    fields?: Record<string, string>;
  };
}
