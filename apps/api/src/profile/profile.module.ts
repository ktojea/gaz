import { Module } from '@nestjs/common';
import { ProfileService } from './profile.service';
import { ProfileController, ProfilesLookupController } from './profile.controller';
import { AchievementsController } from './achievements.controller';
import { LeaderboardController } from './leaderboard.controller';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';

@Module({
  controllers: [ProfileController, ProfilesLookupController, AchievementsController, LeaderboardController],
  providers: [ProfileService, TmaAuthGuard, OnboardedGuard],
  exports: [ProfileService],
})
export class ProfileModule {}
