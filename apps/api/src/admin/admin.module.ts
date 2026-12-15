import { Module } from '@nestjs/common';
import { AdminController } from './admin.controller';
import { MetricsService } from './metrics.service';
import { AdminActionsService } from './admin-actions.service';
import { AdminGuard } from './admin.guard';
import { NudgeService } from './nudge.service';
import { NotificationsModule } from '../notifications/notifications.module';
import { UniRequestModule } from '../uni-request/uni-request.module';
import { VoiceModule } from '../voice/voice.module';

@Module({
  imports: [NotificationsModule, UniRequestModule, VoiceModule],
  controllers: [AdminController],
  providers: [MetricsService, AdminActionsService, AdminGuard, NudgeService],
})
export class AdminModule {}
