import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ReactionWriteSchema, type ReactionWriteInput } from '@gaz/shared';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { OnboardedGuard } from '../auth/onboarded.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { ReactionsService } from './reactions.service';

@ApiTags('reactions')
@ApiSecurity('tma')
@Controller()
@UseGuards(TmaAuthGuard, OnboardedGuard)
export class ReactionsController {
  constructor(private readonly svc: ReactionsService) {}

  /** PUT идемпотентен: повтор той же реакции не плодит дубликат (ФТ-017). */
  @Put('reactions/:targetUserId')
  @HttpCode(200)
  react(
    @CurrentAuth() auth: AuthContext,
    @Param('targetUserId', ParseIntPipe) targetUserId: number,
    @Body(new ZodPipe(ReactionWriteSchema)) body: ReactionWriteInput,
  ) {
    return this.svc.react(auth.profileId!, targetUserId, body);
  }

  @Get('me/matches')
  matches(@CurrentAuth() auth: AuthContext, @Query('cursor') cursor?: string) {
    const c = cursor ? Number(cursor) : undefined;
    return this.svc.myMatches(auth.profileId!, Number.isFinite(c as number) ? c : undefined);
  }

  /** Входящие симпатии (кто лайкнул меня, ещё не взаимно). */
  @Get('me/likes')
  likes(@CurrentAuth() auth: AuthContext, @Query('cursor') cursor?: string) {
    const c = cursor ? Number(cursor) : undefined;
    return this.svc.incomingLikes(auth.profileId!, Number.isFinite(c as number) ? c : undefined);
  }

  /** SR-34: кто перешёл в мой Telegram через gaz (раздел «Открывали профиль»). */
  @Get('me/tg-openers')
  tgOpeners(@CurrentAuth() auth: AuthContext, @Query('cursor') cursor?: string) {
    return this.svc.tgOpeners(auth.profileId!, cursor || undefined);
  }

  /**
   * SR-33: отметить входящие симпатии просмотренными (чтобы всплывашка «новые
   * симпатии» не показывалась повторно). Тело `{ actorId?: number[] }` — id авторов
   * лайков; без него помечаются все непросмотренные входящие лайки. Идемпотентно.
   */
  @Post('me/likes/seen')
  @HttpCode(200)
  markLikesSeen(@CurrentAuth() auth: AuthContext, @Body() body?: { actorId?: number[] }) {
    const ids = Array.isArray(body?.actorId)
      ? body!.actorId.map(Number).filter((n) => Number.isFinite(n))
      : undefined;
    return this.svc.markLikesSeen(auth.profileId!, ids);
  }
}
