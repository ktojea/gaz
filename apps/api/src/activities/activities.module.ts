import { Module } from '@nestjs/common';
import { ActivitiesService } from './activities.service';
import { ActivitiesController } from './activities.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventsModule } from '../events/events.module';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';

@Module({
  imports: [NotificationsModule, EventsModule],
  controllers: [ActivitiesController],
  providers: [ActivitiesService, TmaAuthGuard, OnboardedGuard],
})
export class ActivitiesModule {}
