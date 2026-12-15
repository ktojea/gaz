import { Module } from '@nestjs/common';
import { UniRequestService } from './uni-request.service';
import { UniRequestController } from './uni-request.controller';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [NotificationsModule],
  controllers: [UniRequestController],
  providers: [UniRequestService],
  exports: [UniRequestService],
})
export class UniRequestModule {}
