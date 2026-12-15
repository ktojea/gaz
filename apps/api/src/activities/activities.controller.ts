import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  ActivityCreateSchema,
  ActivityListQuerySchema,
  ActivityReportSchema,
  type ActivityCreateInput,
  type ActivityReportInput,
} from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ActivitiesService } from './activities.service';

@ApiTags('activities')
@ApiSecurity('tma')
@Controller('activities')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class ActivitiesController {
  constructor(private readonly svc: ActivitiesService) {}

  @Post()
  @HttpCode(201)
  create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(ActivityCreateSchema)) body: ActivityCreateInput) {
    return this.svc.create(auth.profileId!, body);
  }

  @Get()
  list(@CurrentAuth() auth: AuthContext, @Query(new ZodPipe(ActivityListQuerySchema)) q: any) {
    return this.svc.list(auth.profileId!, q);
  }

  // «Мои» — статичный путь ДО параметрического :id.
  @Get('mine')
  mine(@CurrentAuth() auth: AuthContext) {
    return this.svc.mine(auth.profileId!);
  }

  @Get(':id')
  detail(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.detail(auth.profileId!, id);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.remove(auth.profileId!, id);
  }

  @Put(':id/join')
  @HttpCode(200)
  join(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.join(auth.profileId!, id);
  }

  @Delete(':id/join')
  @HttpCode(204)
  leave(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.leave(auth.profileId!, id);
  }

  @Post(':id/report')
  @HttpCode(200)
  report(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(ActivityReportSchema)) body: ActivityReportInput,
  ) {
    return this.svc.report(auth.profileId!, id, body);
  }
}
