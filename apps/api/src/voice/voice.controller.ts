import { Body, Controller, Headers, HttpCode, Post, RawBodyRequest, Req, UseGuards } from '@nestjs/common';
import type { Request } from 'express';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { VoiceService } from './voice.service';

/** Беседка (SPEC-VOICE-01). Ф0-спайк: выдача LiveKit-токена + приёмник webhook. */
@ApiTags('voice')
@Controller('voice')
export class VoiceController {
  constructor(private readonly svc: VoiceService) {}

  /** Токен для входа в тестовую спайк-комнату (SR-36, упрощённо для Ф0). */
  @Post('spike-token')
  @ApiSecurity('tma')
  @UseGuards(TmaAuthGuard)
  async spikeToken(@CurrentAuth() auth: AuthContext, @Body() body: { room?: string }) {
    const t = auth.telegram;
    const name = [t.firstName, t.lastName].filter(Boolean).join(' ').trim() || t.username || 'gaz';
    // На Ф0 identity УНИКАЛЬНА на каждое подключение (+суффикс): иначе один и тот же аккаунт
    // на двух устройствах даёт одинаковую identity → LiveKit выбивает первого (пинг-понг). В Ф1
    // identity = profileId (стабильная, один участник = одно устройство).
    const suffix = Math.random().toString(36).slice(2, 8);
    const identity = 'u' + (auth.profileId ?? t.id) + '-' + suffix;
    return this.svc.spikeToken({ identity, name, room: body?.room });
  }

  /**
   * Приёмник LiveKit-webhooks (SR-39). Подпись проверяется секретом LiveKit (Authorization-заголовок
   * + сырое тело). Всегда 200, чтобы LiveKit не ретраил бесконечно; ошибки логируются в сервисе.
   */
  @Post('webhook')
  @HttpCode(200)
  async webhook(
    @Req() req: RawBodyRequest<Request>,
    @Headers('authorization') authHeader?: string,
  ): Promise<{ ok: true }> {
    const raw = req.rawBody?.toString('utf8') ?? '';
    await this.svc.handleWebhook(raw, authHeader);
    return { ok: true };
  }
}
