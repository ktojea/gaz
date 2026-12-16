import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';

/**
 * Простая защита админ-эндпоинтов по статичному токену из ADMIN_TOKEN.
 * Заголовок: `x-admin-token: <token>`. Пустой ADMIN_TOKEN → доступ закрыт всем
 * (безопасный дефолт). Панель — вне клиентского мини-аппа (§3 ТЗ).
 *
 * Гостевой доступ на просмотр: AdminViewerGuard дополнительно принимает
 * ADMIN_VIEWER_TOKEN — но только на GET агрегатов (metrics/system/voice-telemetry).
 * Все мутирующие ручки и персональные выборки (users/visitors/logs/nudge/*)
 * остаются только под ADMIN_TOKEN.
 */
@Injectable()
export class AdminGuard implements CanActivate {
  /** Подкласс включает приём гостевого токена (только GET-агрегаты). */
  protected readonly allowViewer: boolean = false;

  constructor(private readonly config: ConfigService) {}

  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const provided = req.header('x-admin-token') ?? '';
    const admin = this.config.get<string>('ADMIN_TOKEN', '');
    const viewer = this.config.get<string>('ADMIN_VIEWER_TOKEN', '');
    // Полный доступ — админ-токеном (сравнение первым: совпадение токенов = админ).
    if (admin && provided === admin) return true;
    // Гостевой — токеном просмотра и только на чтение агрегатов.
    if (this.allowViewer && viewer && provided === viewer && req.method === 'GET') return true;
    throw ApiError.unauthorized('Требуется корректный админ-токен');
  }
}

/** Гостевой доступ проверяющего: просмотр агрегатов панели без права изменений. */
@Injectable()
export class AdminViewerGuard extends AdminGuard {
  protected readonly allowViewer = true;
}
