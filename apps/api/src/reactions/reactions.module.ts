import { Module } from '@nestjs/common';
import { ReactionsService } from './reactions.service';
import { ReactionsController } from './reactions.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProfileModule } from '../profile/profile.module';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';

@Module({
  imports: [NotificationsModule, ProfileModule],
  controllers: [ReactionsController],
  providers: [ReactionsService, TmaAuthGuard, OnboardedGuard],
})
export class ReactionsModule {}
