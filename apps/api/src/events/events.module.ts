import { Module } from '@nestjs/common';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { VisitorsModule } from '../visitors/visitors.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ProfileModule } from '../profile/profile.module';

@Module({
  imports: [VisitorsModule, NotificationsModule, ProfileModule],
  controllers: [EventsController],
  providers: [EventsService, TmaAuthGuard],
  exports: [EventsService],
})
export class EventsModule {}
