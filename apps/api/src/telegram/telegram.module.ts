import { Module } from '@nestjs/common';
import { TelegramController } from './telegram.controller';
import { NotificationsModule } from '../notifications/notifications.module';
import { VisitorsModule } from '../visitors/visitors.module';
import { ProfileModule } from '../profile/profile.module';

@Module({
  imports: [NotificationsModule, VisitorsModule, ProfileModule],
  controllers: [TelegramController],
})
export class TelegramModule {}
