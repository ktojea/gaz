import { Module } from '@nestjs/common';
import { VoiceController } from './voice.controller';
import { VoiceRoomsController } from './voice-rooms.controller';
import { VoiceService } from './voice.service';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { EventsModule } from '../events/events.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [EventsModule, NotificationsModule],
  controllers: [VoiceController, VoiceRoomsController],
  providers: [VoiceService, TmaAuthGuard, OnboardedGuard],
  exports: [VoiceService],
})
export class VoiceModule {}
