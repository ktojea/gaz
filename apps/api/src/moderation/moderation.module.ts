import { Module } from '@nestjs/common';
import { ModerationService } from './moderation.service';
import { ModerationController } from './moderation.controller';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';

@Module({
  controllers: [ModerationController],
  providers: [ModerationService, TmaAuthGuard, OnboardedGuard],
})
export class ModerationModule {}
