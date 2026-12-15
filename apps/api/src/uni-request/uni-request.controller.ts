import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { UniRequestSchema, type UniRequestInput } from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { UniRequestService } from './uni-request.service';

/** Заявка «не нашёл свой вуз». Доступна гостю (онбординг, профиля ещё нет) — только TmaAuthGuard. */
@ApiTags('uni-request')
@ApiSecurity('tma')
@Controller('uni-request')
@UseGuards(TmaAuthGuard)
export class UniRequestController {
  constructor(private readonly svc: UniRequestService) {}

  @Post()
  @HttpCode(200)
  create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(UniRequestSchema)) body: UniRequestInput) {
    return this.svc.create(auth.telegram, body);
  }
}
