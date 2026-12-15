import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  ProfilePatchSchema,
  ProfileWriteSchema,
  type ProfilePatchInput,
  type ProfileWriteInput,
} from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ApiError } from '../common/api-error';
import { ProfileService } from './profile.service';

@ApiTags('profile')
@ApiSecurity('tma')
@Controller('me/profile')
@UseGuards(TmaAuthGuard)
export class ProfileController {
  constructor(private readonly svc: ProfileService) {}

  @Get()
  @UseGuards(OnboardedGuard)
  get(@CurrentAuth() auth: AuthContext) {
    return this.svc.getMine(auth.profileId!);
  }

  /** Завершение онбординга. 409, если профиль уже есть. */
  @Post()
  @HttpCode(201)
  create(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(ProfileWriteSchema)) body: ProfileWriteInput) {
    if (auth.profileId) throw ApiError.conflict('Профиль уже существует');
    return this.svc.create(auth.telegram.id, auth.telegram, body);
  }

  @Patch()
  @UseGuards(OnboardedGuard)
  patch(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(ProfilePatchSchema)) body: ProfilePatchInput) {
    return this.svc.patch(auth.profileId!, body);
  }

  @Post('hide')
  @HttpCode(200)
  @UseGuards(OnboardedGuard)
  hide(@CurrentAuth() auth: AuthContext) {
    return this.svc.setHidden(auth.profileId!, true);
  }

  @Post('unhide')
  @HttpCode(200)
  @UseGuards(OnboardedGuard)
  unhide(@CurrentAuth() auth: AuthContext) {
    return this.svc.setHidden(auth.profileId!, false);
  }

  @Delete()
  @HttpCode(204)
  @UseGuards(OnboardedGuard)
  remove(@CurrentAuth() auth: AuthContext) {
    return this.svc.remove(auth.profileId!);
  }
}

/** SR-36 / SPEC-CTC-01 §3.2: поиск профиля по telegram-нику. */
@ApiTags('profile')
@ApiSecurity('tma')
@Controller('profiles')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class ProfilesLookupController {
  constructor(private readonly svc: ProfileService) {}

  /** Резолв @ника в публичную карточку. 404 — если не найден/скрыт. */
  @Get('by-username/:username')
  byUsername(@Param('username') username: string) {
    return this.svc.findByUsernamePublic(username).then((card) => ({ card }));
  }
}
