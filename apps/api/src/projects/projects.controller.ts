import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  ProjectApplySchema,
  ProjectCloseSchema,
  ProjectCreateSchema,
  ProjectListQuerySchema,
  ProjectReportSchema,
  type ProjectApplyInput,
  type ProjectCloseInput,
  type ProjectCreateInput,
  type ProjectReportInput,
} from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ProjectsService } from './projects.service';

@ApiTags('projects')
@ApiSecurity('tma')
@Controller('projects')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class ProjectsController {
  constructor(private readonly svc: ProjectsService) {}

  @Post()
  @HttpCode(201)
  create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(ProjectCreateSchema)) body: ProjectCreateInput) {
    return this.svc.create(auth.profileId!, body);
  }

  @Get()
  list(@CurrentAuth() auth: AuthContext, @Query(new ZodPipe(ProjectListQuerySchema)) q: any) {
    return this.svc.list(auth.profileId!, q);
  }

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

  @Put(':id/apply')
  @HttpCode(200)
  apply(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number, @Body(new ZodPipe(ProjectApplySchema)) body: ProjectApplyInput) {
    return this.svc.apply(auth.profileId!, id, body);
  }

  @Delete(':id/apply')
  @HttpCode(204)
  withdraw(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.withdraw(auth.profileId!, id);
  }

  @Post(':id/close')
  @HttpCode(200)
  close(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number, @Body(new ZodPipe(ProjectCloseSchema)) body: ProjectCloseInput) {
    return this.svc.setClosed(auth.profileId!, id, body.closed);
  }

  @Post(':id/report')
  @HttpCode(200)
  report(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number, @Body(new ZodPipe(ProjectReportSchema)) body: ProjectReportInput) {
    return this.svc.report(auth.profileId!, id, body);
  }
}
