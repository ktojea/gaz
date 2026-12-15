import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import type { ApiErrorBody, ApiErrorCode } from '@gaz/shared';
import { ApiError } from './api-error';
import { PrismaService } from '../prisma/prisma.service';

/** Приводит любую ошибку к единому телу { error: { code, message, fields } }
 *  и сохраняет 4xx/5xx в error_logs для админ-панели. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger('Http');

  constructor(private readonly prisma: PrismaService) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request>();

    let status: number;
    let code: ApiErrorCode;
    let message: string;
    let fields: Record<string, string> | undefined;

    if (exception instanceof ApiError) {
      status = exception.getStatus();
      code = exception.code;
      message = exception.message;
      fields = exception.fields;
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      code = mapStatusToCode(status);
      message = exception.message;
    } else {
      status = 500;
      code = 'forbidden';
      message = 'Внутренняя ошибка сервера';
      this.logger.error('Необработанная ошибка', exception as Error);
    }

    this.persist(req, status, code, message, fields, exception);

    if (status === 500) {
      return res.status(500).json({ error: { code, message } });
    }
    return res.status(status).json({
      error: { code, message, fields },
    } satisfies ApiErrorBody);
  }

  /**
   * Пишем ошибку в БД fire-and-forget — не блокируем ответ. Логируем 4xx/5xx,
   * КРОМЕ 401 (шумный поток неавторизованных/просроченных initData — не баг приложения).
   */
  private persist(
    req: Request,
    status: number,
    code: string,
    message: string,
    fields: Record<string, string> | undefined,
    exception: unknown,
  ) {
    if (status < 400 || status === 401) return;

    const tg = req.auth?.telegram;
    // Для 500 в поле fields кладём краткий стек (первая строка), чтобы было за что зацепиться.
    let fieldsStr: string | null = null;
    if (fields && Object.keys(fields).length) {
      fieldsStr = safeTrim(JSON.stringify(fields), 2000);
    } else if (status === 500 && exception instanceof Error && exception.stack) {
      fieldsStr = safeTrim(exception.stack.split('\n').slice(0, 4).join('\n'), 2000);
    }

    this.prisma.errorLog
      .create({
        data: {
          status,
          code: safeTrim(code, 40),
          method: safeTrim(req.method ?? '?', 10),
          path: safeTrim((req.originalUrl ?? req.url ?? '').split('?')[0], 300),
          message: safeTrim(message, 500),
          fields: fieldsStr,
          telegramId: tg?.id != null ? BigInt(tg.id) : null,
          username: tg?.username ? safeTrim(tg.username, 64) : null,
        },
      })
      .catch((e) => this.logger.warn(`Не удалось записать error_log: ${(e as Error).message}`));
  }
}

function safeTrim(s: string, max: number): string {
  return s.length > max ? s.slice(0, max) : s;
}

function mapStatusToCode(status: number): ApiErrorCode {
  switch (status) {
    case 401:
      return 'unauthorized';
    case 403:
      return 'forbidden';
    case 404:
      return 'not_found';
    case 409:
      return 'conflict';
    case 422:
      return 'validation_failed';
    default:
      return 'forbidden';
  }
}
