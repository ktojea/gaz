import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ProfileService } from './profile.service';

/** Рейтинг по приглашённым (кубок в шапке). */
@ApiTags('profile')
@ApiSecurity('tma')
@Controller('me')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class LeaderboardController {
  constructor(private readonly svc: ProfileService) {}

  @Get('leaderboard')
  leaderboard(@CurrentAuth() auth: AuthContext) {
    return this.svc.referralLeaderboard(auth.profileId!);
  }
}
