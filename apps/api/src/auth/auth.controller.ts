import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from './tma-auth.guard';
import { CurrentAuth } from './current-user.decorator';
import type { AuthContext } from './auth-context';
import { ProfileService } from '../profile/profile.service';

/**
 * POST /auth/session в SPEC-API; здесь GET — семантически чистая проверка
 * сессии без побочных эффектов. Возвращает роль, свой краткий профиль и
 * данные Telegram (SR-01/SR-02). initData валиден → 200; иначе гвард даёт 401.
 */
@ApiTags('auth')
@ApiSecurity('tma')
@Controller('auth')
@UseGuards(TmaAuthGuard)
export class AuthController {
  constructor(private readonly profiles: ProfileService) {}

  @Get('session')
  async session(@CurrentAuth() auth: AuthContext) {
    const me = auth.profileId ? await this.profiles.getByIdPublic(auth.profileId) : null;
    return {
      role: auth.role,
      me,
      telegram: {
        id: auth.telegram.id,
        username: auth.telegram.username ?? null,
        firstName: auth.telegram.firstName ?? null,
        photoUrl: auth.telegram.photoUrl ?? null,
      },
    };
  }
}
