import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { spawn } from 'node:child_process';
import { createGzip } from 'node:zlib';
import type { Response } from 'express';
import Docker from 'dockerode';
import { VoiceService } from '../voice/voice.service';
import { ApiError } from '../common/api-error';

/**
 * Админ-действия сервера: бэкап БД, завершение всех бесед, очистка docker-образов.
 * Все вызовы — только из AdminController под AdminGuard (x-admin-token).
 */
@Injectable()
export class AdminActionsService {
  private readonly log = new Logger(AdminActionsService.name);
  constructor(
    private readonly cfg: ConfigService,
    private readonly voice: VoiceService,
  ) {}

  /** pg_dump БД → gzip-стрим в ответ (скачивание). pg_dump ставится в образ (postgresql-client). */
  dbBackup(res: Response): void {
    const url = this.cfg.get<string>('DATABASE_URL') || '';
    if (!url) throw ApiError.validation('DATABASE_URL не задан');
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    res.setHeader('Content-Type', 'application/gzip');
    res.setHeader('Content-Disposition', `attachment; filename="gaz-${stamp}.sql.gz"`);

    // pg_dump берёт строку подключения из аргумента; --no-owner для переносимого дампа.
    const dump = spawn('pg_dump', ['--no-owner', '--clean', '--if-exists', url], {
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const gzip = createGzip();
    dump.stdout.pipe(gzip).pipe(res);

    let errText = '';
    dump.stderr.on('data', (d) => {
      errText += String(d);
    });
    dump.on('error', (e) => {
      this.log.error(`pg_dump spawn failed: ${e.message}`);
      if (!res.headersSent) res.status(500);
      res.end();
    });
    dump.on('close', (code) => {
      if (code !== 0) this.log.error(`pg_dump exited ${code}: ${errText.slice(0, 500)}`);
    });
  }

  /** Завершить все беседы (делегируем в VoiceService). */
  endAllVoice(): Promise<{ ended: number }> {
    return this.voice.endAllRooms();
  }

  /**
   * Освободить docker-место: неиспользуемые образы + build cache (главный пожиратель — копится
   * с каждой пересборки). НИКОГДА не трогает образы работающих контейнеров (Docker их защищает).
   * Побочка: следующая сборка на деплое будет медленнее (кэш сборки очищен). Требует docker.sock.
   */
  async pruneImages(): Promise<{ reclaimedMb: number; imagesMb: number; cacheMb: number }> {
    const docker = new Docker({ socketPath: '/var/run/docker.sock' });
    let imagesBytes = 0;
    let cacheBytes = 0;
    try {
      // dangling=false → все НЕиспользуемые образы (не только висячие). В работе — защищены.
      const img = await docker.pruneImages({ filters: JSON.stringify({ dangling: ['false'] }) });
      imagesBytes = (img as { SpaceReclaimed?: number }).SpaceReclaimed ?? 0;
    } catch (e) {
      this.log.warn(`pruneImages(images) failed: ${String(e)}`);
    }
    try {
      // Build cache целиком (у нас он весь неактивен) — основной источник занятого места.
      const bc = await docker.pruneBuilder();
      cacheBytes = (bc as { SpaceReclaimed?: number }).SpaceReclaimed ?? 0;
    } catch (e) {
      this.log.warn(`pruneImages(buildcache) failed: ${String(e)}`);
    }
    const mb = (b: number) => Math.round(b / 1048576);
    if (imagesBytes === 0 && cacheBytes === 0) {
      // Обе операции ничего не дали — вероятно docker недоступен (или уже чисто).
      throw ApiError.validation('Нечего чистить или docker недоступен.');
    }
    return { reclaimedMb: mb(imagesBytes + cacheBytes), imagesMb: mb(imagesBytes), cacheMb: mb(cacheBytes) };
  }
}
