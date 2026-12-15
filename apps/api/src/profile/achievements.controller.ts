import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { AchievementsWriteSchema, type AchievementsWriteInput } from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ProfileService } from './profile.service';

/** Пользовательские достижения (SPEC-ACH-01). Только свои; чужие — в проекции карточки. */
@ApiTags('profile')
@ApiSecurity('tma')
@Controller('me/achievements')
@UseGuards(TmaAuthGuard)
export class AchievementsController {
  constructor(private readonly svc: ProfileService) {}

  @Get()
  @UseGuards(OnboardedGuard)
  list(@CurrentAuth() auth: AuthContext) {
    return this.svc.getAchievements(auth.profileId!);
  }

  /** Атомарная замена всего списка (add/edit/delete/reorder), лимит ≤10. */
  @Put()
  @UseGuards(OnboardedGuard)
  replace(
    @CurrentAuth() auth: AuthContext,
    @Body(new ZodPipe(AchievementsWriteSchema)) body: AchievementsWriteInput,
  ) {
    return this.svc.replaceAchievements(auth.profileId!, body.items);
  }
}
