import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';

/**
 * Простая защита админ-эндпоинтов по статичному токену из ADMIN_TOKEN.
 * Заголовок: `x-admin-token: <token>`. Пустой ADMIN_TOKEN → доступ закрыт всем
 * (безопасный дефолт). Панель — вне клиентского мини-аппа (§3 ТЗ).
 */
@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const provided = req.header('x-admin-token') ?? '';
    const expected = this.config.get<string>('ADMIN_TOKEN', '');
    if (!expected || provided !== expected) {
      throw ApiError.unauthorized('Требуется корректный админ-токен');
    }
    return true;
  }
}
