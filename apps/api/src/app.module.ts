import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AllExceptionsFilter } from './common/all-exceptions.filter';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { DirectoriesModule } from './directories/directories.module';
import { ProfileModule } from './profile/profile.module';
import { CatalogModule } from './catalog/catalog.module';
import { ReactionsModule } from './reactions/reactions.module';
import { ModerationModule } from './moderation/moderation.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TelegramModule } from './telegram/telegram.module';
import { FeedbackModule } from './feedback/feedback.module';
import { ActivitiesModule } from './activities/activities.module';
import { ProjectsModule } from './projects/projects.module';
import { EventsModule } from './events/events.module';
import { UniRequestModule } from './uni-request/uni-request.module';
import { AdminModule } from './admin/admin.module';
import { HealthModule } from './health/health.module';
import { VoiceModule } from './voice/voice.module';
import { validateEnv } from './config/env';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AuthModule,
    DirectoriesModule,
    ProfileModule,
    CatalogModule,
    ReactionsModule,
    ModerationModule,
    NotificationsModule,
    TelegramModule,
    FeedbackModule,
    ActivitiesModule,
    ProjectsModule,
    EventsModule,
    UniRequestModule,
    AdminModule,
    HealthModule,
    VoiceModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
