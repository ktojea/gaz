import { Body, Controller, Delete, HttpCode, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import {
  VoiceGrantSchema,
  VoiceHandSchema,
  VoiceModerateSchema,
  VoiceTelemetrySchema,
  type VoiceGrantInput,
  type VoiceHandInput,
  type VoiceModerateInput,
  type VoiceTelemetryInput,
} from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { VoiceService } from './voice.service';

/**
 * Беседка как раздел активности (SPEC-VOICE-01 §3). Маршруты вида `activities/:id/voice/*`.
 */
@ApiTags('voice')
@ApiSecurity('tma')
@Controller('activities/:id/voice')
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class VoiceRoomsController {
  constructor(private readonly svc: VoiceService) {}

  /** Выдача LiveKit access-token в беседку с ролевыми grants (SR-36). */
  @Post('token')
  @HttpCode(200)
  token(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.roomToken(auth.profileId!, id);
  }

  /** Поднять/опустить руку (listener, SR-35). */
  @Post('hand')
  @HttpCode(200)
  hand(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(VoiceHandSchema)) body: VoiceHandInput,
  ) {
    return this.svc.raiseHand(auth.profileId!, id, body.raised);
  }

  /** Хост выдаёт/забирает право говорить (SR-35). → обновлённый список участников. */
  @Post('grant')
  @HttpCode(200)
  grant(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(VoiceGrantSchema)) body: VoiceGrantInput,
  ) {
    return this.svc.grant(auth.profileId!, id, body);
  }

  /** Хост-модерация: mute/remove (SR-37/41). */
  @Post('moderate')
  @HttpCode(200)
  moderate(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(VoiceModerateSchema)) body: VoiceModerateInput,
  ) {
    return this.svc.moderate(auth.profileId!, id, body);
  }

  /** Выйти из беседки; выход хоста завершает беседку (SR-39). */
  @Delete('session')
  @HttpCode(204)
  session(@CurrentAuth() auth: AuthContext, @Param('id', ParseIntPipe) id: number) {
    return this.svc.leaveSession(auth.profileId!, id);
  }

  /** Телеметрия соединения (мониторинг реконнектов). */
  @Post('telemetry')
  @HttpCode(204)
  telemetry(
    @CurrentAuth() auth: AuthContext,
    @Param('id', ParseIntPipe) id: number,
    @Body(new ZodPipe(VoiceTelemetrySchema)) body: VoiceTelemetryInput,
  ) {
    return this.svc.logTelemetry(auth.profileId!, auth.telegram.id, id, body);
  }
}
