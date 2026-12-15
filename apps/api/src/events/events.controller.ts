import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { EventsService } from './events.service';

/** Событие воронки от клиента. Доступно любому аутентифицированному (в т.ч. гостю). */
@ApiTags('events')
@ApiSecurity('tma')
@Controller('events')
@UseGuards(TmaAuthGuard)
export class EventsController {
  constructor(private readonly svc: EventsService) {}

  @Post()
  @HttpCode(204)
  async log(
    @CurrentAuth() auth: AuthContext,
    @Body() body: { type?: string; value?: number; targetHandle?: string; targetProfileId?: number },
  ): Promise<void> {
    const t = auth.telegram;
    const name = [t.firstName, t.lastName].filter(Boolean).join(' ').trim() || undefined;
    await this.svc.log(t.id, String(body?.type ?? ''), { username: t.username, name }, body?.value, {
      handle: body?.targetHandle,
      profileId: body?.targetProfileId,
    });
  }
}
