import { Body, Controller, Delete, HttpCode, Param, ParseIntPipe, Post, Put, Res, UseGuards } from '@nestjs/common';
import type { Response } from 'express';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ReportWriteSchema, type ReportWriteInput } from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ModerationService } from './moderation.service';

@ApiTags('moderation')
@ApiSecurity('tma')
@Controller()
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class ModerationController {
  constructor(private readonly svc: ModerationService) {}

  /**
   * POST /reports: 201 при создании новой жалобы, 200 при присоединении к
   * существующей открытой (ФТ-020). Статус выставляем вручную через passthrough,
   * тело ответа — сама жалоба (report).
   */
  @Post('reports')
  async report(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodPipe(ReportWriteSchema)) body: ReportWriteInput,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { created, report } = await this.svc.report(auth.profileId!, body);
    res.status(created ? 201 : 200);
    return report;
  }

  @Put('blocks/:targetUserId')
  @HttpCode(200)
  block(@CurrentAuth() auth: AuthContext, @Param('targetUserId', ParseIntPipe) targetUserId: number) {
    return this.svc.block(auth.profileId!, targetUserId);
  }

  @Delete('blocks/:targetUserId')
  @HttpCode(204)
  unblock(@CurrentAuth() auth: AuthContext, @Param('targetUserId', ParseIntPipe) targetUserId: number) {
    return this.svc.unblock(auth.profileId!, targetUserId);
  }
}
