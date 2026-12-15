import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { ApiError } from '../common/api-error';

/**
 * Защищает каталог/реакции/модерацию: требует завершённого профиля.
 * Гость → 403 onboarding_required (ФТ-002); забанен → 403 banned (ФТ-022).
 * Навешивается ПОСЛЕ TmaAuthGuard (тот наполняет request.auth).
 */
@Injectable()
export class OnboardedGuard implements CanActivate {
  canActivate(ctx: ExecutionContext): boolean {
    const req = ctx.switchToHttp().getRequest<Request>();
    const auth = req.auth;
    if (!auth) throw ApiError.unauthorized();
    if (auth.banned) throw ApiError.banned();
    if (auth.role !== 'student' || auth.profileId == null) {
      throw ApiError.onboardingRequired();
    }
    return true;
  }
}
