import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';
import { verifyInitData } from './init-data';
import type { AuthContext } from './auth-context';

/**
 * Глобальный (по факту — навешивается на защищённые контроллеры) guard:
 * извлекает Authorization: tma <initData>, проверяет подпись (SR-01),
 * вычисляет роль guest|student по наличию профиля и кладёт AuthContext в request.
 * Невалидный/просроченный/отсутствующий initData → 401 (ФТ-001, негатив).
 */
@Injectable()
export class TmaAuthGuard implements CanActivate {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<Request>();
    const header = req.header('authorization') ?? '';
    const initData = header.startsWith('tma ') ? header.slice(4) : undefined;

    const botToken = this.config.get<string>('TELEGRAM_BOT_TOKEN', '');
    const ttl = this.config.get<number>('INITDATA_TTL_SECONDS', 86_400);

    const result = verifyInitData(initData, botToken, ttl);
    if (!result.ok || !result.identity) {
      throw ApiError.unauthorized('Недействительные данные авторизации Telegram');
    }

    const profile = await this.prisma.profile.findUnique({
      where: { telegramId: BigInt(result.identity.id) },
      select: { id: true, status: true },
    });

    const auth: AuthContext = {
      telegram: result.identity,
      role: profile ? 'student' : 'guest',
      profileId: profile?.id ?? null,
      banned: profile?.status === 'BANNED',
    };
    req.auth = auth;
    return true;
  }
}
