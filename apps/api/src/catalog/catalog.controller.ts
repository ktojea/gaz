import { Controller, Get, Param, ParseIntPipe, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { CatalogListQuerySchema, SwipeQuerySchema } from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { CatalogService } from './catalog.service';

@ApiTags('catalog')
@ApiSecurity('tma')
@Controller('catalog')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class CatalogController {
  constructor(private readonly svc: CatalogService) {}

  @Get('swipe')
  swipe(@CurrentAuth() auth: AuthContext, @Query(new ZodPipe(SwipeQuerySchema)) q: any) {
    return this.svc.swipe(auth.profileId!, q);
  }

  @Get('list')
  list(@CurrentAuth() auth: AuthContext, @Query(new ZodPipe(CatalogListQuerySchema)) q: any) {
    return this.svc.list(auth.profileId!, q);
  }

  @Get('cards/:userId')
  card(@CurrentAuth() auth: AuthContext, @Param('userId', ParseIntPipe) userId: number) {
    return this.svc.card(auth.profileId!, userId);
  }
}
