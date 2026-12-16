import { Body, Controller, Get, Header, HttpCode, Param, ParseIntPipe, Post, Query, Req, Res, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { AdminGuard, AdminViewerGuard } from './admin.guard';
import { MetricsService } from './metrics.service';
import { AdminActionsService } from './admin-actions.service';
import { NudgeService } from './nudge.service';
import { UniRequestService } from '../uni-request/uni-request.service';
import { DASHBOARD_HTML } from './dashboard.html';

@ApiTags('admin')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly metrics: MetricsService,
    private readonly actions: AdminActionsService,
    private readonly nudge: NudgeService,
    private readonly uniRequests: UniRequestService,
    private readonly config: ConfigService,
  ) {}

  /** Уровень доступа по предъявленному токену — UI панели прячет лишнее для гостя. */
  @Get('access')
  @UseGuards(AdminViewerGuard)
  accessLevel(@Req() req: Request) {
    const provided = req.header('x-admin-token') ?? '';
    return { role: provided === this.config.get<string>('ADMIN_TOKEN', '') ? 'admin' : 'viewer' };
  }

  /** Ресурсы VPS + статус контейнеров. Только админ-токен. */
  @Get('system')
  @UseGuards(AdminGuard)
  systemJson() {
    return this.metrics.system();
  }

  /** Телеметрия реконнектов беседки за 24ч. Только админ-токен. */
  @Get('voice-telemetry')
  @UseGuards(AdminGuard)
  voiceTelemetryJson() {
    return this.metrics.voiceTelemetry();
  }

  /** Действие: бэкап БД (pg_dump → gzip-скачивание). Защищено админ-токеном. */
  @Post('actions/db-backup')
  @UseGuards(AdminGuard)
  dbBackup(@Res() res: Response) {
    this.actions.dbBackup(res);
  }

  /** Действие: завершить все беседы. Защищено админ-токеном. */
  @Post('actions/end-all-voice')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  endAllVoice() {
    return this.actions.endAllVoice();
  }

  /** Действие: очистить старые docker-образы. Защищено админ-токеном. */
  @Post('actions/prune-images')
  @HttpCode(200)
  @UseGuards(AdminGuard)
  pruneImages() {
    return this.actions.pruneImages();
  }

  /** JSON-метрики. Админ-токен или гостевой токен просмотра (x-admin-token). */
  @Get('metrics')
  @UseGuards(AdminViewerGuard)
  metricsJson() {
    return this.metrics.overview();
  }

  /** Список людей (tg id, имя, username, аватар). Защищено админ-токеном. */
  @Get('users')
  @UseGuards(AdminGuard)
  usersJson() {
    return this.metrics.users();
  }

  /** Лента серверных ошибок (4xx/5xx) с keyset-пагинацией. Защищено админ-токеном. */
  @Get('logs')
  @UseGuards(AdminGuard)
  logsJson(@Query('before') before?: string, @Query('only') only?: string) {
    const b = before ? Number(before) : undefined;
    return this.metrics.logs(Number.isFinite(b as number) ? b : undefined, only);
  }

  /** Реестр всех посетителей (бот/мини-апка), в т.ч. без профиля. Защищено админ-токеном. */
  @Get('visitors')
  @UseGuards(AdminGuard)
  visitorsJson(@Query('before') before?: string, @Query('source') source?: string) {
    const b = before ? Number(before) : undefined;
    return this.metrics.visitors(Number.isFinite(b as number) ? b : undefined, source);
  }

  /** Предпросмотр дожима: сколько гостей попадёт под фильтр (без отправки). */
  @Get('nudge/preview')
  @UseGuards(AdminGuard)
  nudgePreview(
    @Query('audience') audience?: string,
    @Query('source') source?: string,
    @Query('sinceDays') sinceDays?: string,
    @Query('step') step?: string,
    @Query('q') q?: string,
  ) {
    const d = sinceDays ? Number(sinceDays) : undefined;
    return this.nudge.preview({ audience, source, sinceDays: Number.isFinite(d as number) ? d : undefined, step, q });
  }

  /** Запуск рассылки: сообщение выбранным получателям (по списку telegramId). */
  @Post('nudge')
  @UseGuards(AdminGuard)
  nudgeRun(@Body() body: { message?: string; telegramIds?: string[]; withFeedback?: boolean }) {
    return this.nudge.run(
      String(body?.message ?? ''),
      Array.isArray(body?.telegramIds) ? body.telegramIds : [],
      !!body?.withFeedback,
    );
  }

  /** Обратная связь по кнопкам дожима (проблема / не интересно). */
  @Get('nudge/feedback')
  @UseGuards(AdminGuard)
  nudgeFeedback() {
    return this.nudge.feedback();
  }

  /** Отметить проблему решённой + уведомить пользователя в боте. */
  @Post('nudge/feedback/:id/resolve')
  @UseGuards(AdminGuard)
  nudgeResolve(@Param('id', ParseIntPipe) id: number) {
    return this.nudge.resolveProblem(id);
  }

  /** Заявки «не нашёл свой вуз» из онбординга. */
  @Get('uni-requests')
  @UseGuards(AdminGuard)
  uniRequestsList() {
    return this.uniRequests.list();
  }

  /** Отметить заявку выполненной + уведомить пользователя, что вуз добавлен. */
  @Post('uni-requests/:id/done')
  @UseGuards(AdminGuard)
  uniRequestDone(@Param('id', ParseIntPipe) id: number) {
    return this.uniRequests.markDone(id);
  }

  /**
   * HTML-дашборд. Страница ПУБЛИЧНА (браузер не может слать x-admin-token на GET),
   * но данные она тянет из /admin/metrics с токеном, который вводится на самой
   * странице и хранится в localStorage. Без токена метрики не отдаются.
   */
  @Get('dashboard')
  @Header('Content-Type', 'text/html; charset=utf-8')
  dashboard(): string {
    return DASHBOARD_HTML;
  }
}
