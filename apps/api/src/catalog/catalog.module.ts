import { Module } from '@nestjs/common';
import { CatalogService } from './catalog.service';
import { CatalogController } from './catalog.controller';
import { ShowcaseController } from './showcase.controller';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';

@Module({
  controllers: [CatalogController, ShowcaseController],
  providers: [CatalogService, TmaAuthGuard, OnboardedGuard],
})
export class CatalogModule {}
