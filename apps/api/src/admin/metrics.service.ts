import { Injectable, Logger } from '@nestjs/common';
import * as os from 'node:os';
import * as si from 'systeminformation';
import Docker from 'dockerode';
import { PrismaService } from '../prisma/prisma.service';

/**
 * Агрегированные метрики для админ-панели. Небольшой набор — расширяется позже.
 * Всё считается запросами-агрегатами (count/groupBy), без выгрузки строк.
 */
@Injectable()
export class MetricsService {
  private readonly log = new Logger(MetricsService.name);
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const now = Date.now();
    const since24h = new Date(now - 24 * 60 * 60 * 1000);
    const since7d = new Date(now - 7 * 24 * 60 * 60 * 1000);

    const [
      profilesByStatus,
      newProfiles24h,
      newProfiles7d,
      likes,
      skips,
      matchesTotal,
      matches7d,
      reportsOpen,
      reportsTotal,
      blocksTotal,
      feedbackOpen,
      feedbackTotal,
      universities,
      directions,
      topUniversitiesRaw,
    ] = await Promise.all([
      this.prisma.profile.groupBy({ by: ['status'], _count: { _all: true } }),
      this.prisma.profile.count({ where: { createdAt: { gte: since24h } } }),
      this.prisma.profile.count({ where: { createdAt: { gte: since7d } } }),
      this.prisma.reaction.count({ where: { type: 'LIKE' } }),
      this.prisma.reaction.count({ where: { type: 'SKIP' } }),
      this.prisma.match.count(),
      this.prisma.match.count({ where: { createdAt: { gte: since7d } } }),
      this.prisma.report.count({ where: { status: { in: ['NEW', 'IN_REVIEW'] } } }),
      this.prisma.report.count(),
      this.prisma.block.count(),
      this.prisma.feedback.count({ where: { status: { in: ['NEW', 'IN_PROGRESS'] } } }),
      this.prisma.feedback.count(),
      this.prisma.university.count({ where: { isActive: true } }),
      this.prisma.direction.count({ where: { isActive: true } }),
      this.prisma.profile.groupBy({
        by: ['universityId'],
        _count: { _all: true },
        orderBy: { _count: { universityId: 'desc' } },
        take: 5,
      }),
    ]);

    const statusCount = (s: string) =>
      profilesByStatus.find((r) => r.status === s)?._count._all ?? 0;

    // Развернём id вузов в названия для топа.
    const uniIds = topUniversitiesRaw.map((r) => r.universityId);
    const uniNames = uniIds.length
      ? await this.prisma.university.findMany({
          where: { id: { in: uniIds } },
          select: { id: true, name: true },
        })
      : [];
    const nameById = new Map(uniNames.map((u) => [u.id, u.name]));

    const totalProfiles = profilesByStatus.reduce((s, r) => s + r._count._all, 0);

    return {
      generatedAt: new Date(now).toISOString(),
      users: {
        total: totalProfiles,
        active: statusCount('ACTIVE'),
        hidden: statusCount('HIDDEN'),
        banned: statusCount('BANNED'),
        new24h: newProfiles24h,
        new7d: newProfiles7d,
      },
      engagement: {
        likes,
        skips,
        matches: matchesTotal,
        matches7d,
        timeTotalSec: await this.timeTotalSec(),
      },
      moderation: {
        reportsOpen,
        reportsTotal,
        blocks: blocksTotal,
      },
      feedback: {
        open: feedbackOpen,
        total: feedbackTotal,
      },
      directories: {
        universities,
        directions,
      },
      topUniversities: topUniversitiesRaw.map((r) => ({
        universityId: r.universityId,
        name: nameById.get(r.universityId) ?? `#${r.universityId}`,
        profiles: r._count._all,
      })),
      voice: await this.voice(),
      funnel: await this.funnel(totalProfiles),
      onboardingFunnel: await this.onboardingFunnel(totalProfiles),
      activity: await this.activity(14),
      last24h: await this.last24h(since24h, newProfiles24h),
      recent: await this.recentActivity(since24h),
    };
  }

  /**
   * Беседки (SPEC-VOICE-01 SR-42): счётчики воронки + идущие сейчас комнаты с числом участников.
   * Комнаты — из Activity(kind=VOICE); конверсии — из events (voice_room_created/join/speak).
   */
  private async voice() {
    const [roomsTotal, liveNow, createdEv, joinEv, joinUsers, speakEv, live] = await Promise.all([
      this.prisma.activity.count({ where: { kind: 'VOICE' } }),
      this.prisma.activity.count({ where: { kind: 'VOICE', liveStatus: 'LIVE' } }),
      this.prisma.event.count({ where: { type: 'voice_room_created' } }),
      this.prisma.event.count({ where: { type: 'voice_join' } }),
      this.prisma.event.findMany({ where: { type: 'voice_join' }, distinct: ['telegramId'], select: { telegramId: true } }),
      this.prisma.event.count({ where: { type: 'voice_speak' } }),
      this.prisma.activity.findMany({
        where: { kind: 'VOICE', liveStatus: 'LIVE' },
        orderBy: { eventAt: 'desc' },
        take: 30,
        select: { id: true, title: true, liveCount: true, speakerCapacity: true, author: { select: { name: true, username: true } } },
      }),
    ]);
    return {
      roomsTotal,
      liveNow,
      roomsCreated: createdEv,
      joins: joinEv,
      uniqueJoiners: joinUsers.length,
      speaks: speakEv,
      liveRooms: live.map((r) => ({
        id: r.id,
        title: r.title,
        liveCount: r.liveCount,
        speakerCapacity: r.speakerCapacity,
        host: r.author.username ? '@' + r.author.username : r.author.name,
      })),
    };
  }

  /**
   * Воронка ОНБОРДИНГА: до какого шага анкеты доходят люди. Считаем уникальных
   * (по telegramId) на каждом шаге onb_step_1..10 + «открыли» и «создали профиль».
   * Один агрегатный запрос по событиям — без нагрузки.
   */
  private async onboardingFunnel(totalProfiles: number) {
    const LABELS: Record<number, string> = {
      1: 'Вуз', 2: 'Факультет', 3: 'Направление', 4: 'Кампус', 5: 'Уровень',
      6: 'Имя и пол', 7: 'Интересы', 8: 'Ищу / могу', 9: 'О себе', 10: 'Финальный экран',
    };
    const [stepRows, openedRows] = await Promise.all([
      this.prisma.$queryRaw<Array<{ type: string; c: number }>>`
        SELECT type, COUNT(DISTINCT telegram_id)::int AS c
        FROM events WHERE type LIKE 'onb_step_%' GROUP BY type`,
      this.prisma.$queryRaw<Array<{ c: number }>>`
        SELECT COUNT(DISTINCT telegram_id)::int AS c FROM events WHERE type = 'open'`,
    ]);
    const byStep = new Map<number, number>();
    for (const r of stepRows) byStep.set(Number(r.type.split('_').pop()), Number(r.c));

    const steps: Array<{ key: string; label: string; count: number }> = [];
    steps.push({ key: 'opened', label: 'Открыли приложение', count: Number(openedRows[0]?.c ?? 0) });
    for (let n = 1; n <= 10; n++) steps.push({ key: 'onb_' + n, label: n + '. ' + LABELS[n], count: byStep.get(n) ?? 0 });
    steps.push({ key: 'created', label: 'Создали профиль', count: totalProfiles });
    return steps;
  }

  /** Счётчики за последние 24 часа (для верхних плашек дашборда). */
  private async last24h(since: Date, newProfiles24h: number) {
    const [opens, dauRows, likes, skips, matches, timeAgg, timeUsers] = await Promise.all([
      this.prisma.event.count({ where: { type: 'open', createdAt: { gte: since } } }),
      this.prisma.event.findMany({ where: { type: 'open', createdAt: { gte: since } }, distinct: ['telegramId'], select: { telegramId: true } }),
      this.prisma.reaction.count({ where: { type: 'LIKE', createdAt: { gte: since } } }),
      this.prisma.reaction.count({ where: { type: 'SKIP', createdAt: { gte: since } } }),
      this.prisma.match.count({ where: { createdAt: { gte: since } } }),
      // Время в приложении за сутки: сумма секунд из событий 'time'.
      this.prisma.event.aggregate({ _sum: { value: true }, where: { type: 'time', createdAt: { gte: since } } }),
      this.prisma.event.findMany({ where: { type: 'time', createdAt: { gte: since } }, distinct: ['telegramId'], select: { telegramId: true } }),
    ]);
    const timeSec = timeAgg._sum.value ?? 0;
    const timeUserCount = timeUsers.length;
    const avgPerUserSec = timeUserCount ? Math.round(timeSec / timeUserCount) : 0;
    // «Пролистывания в ленте» = свайпы карточек (лайк + пропуск).
    return { opens, dau: dauRows.length, signups: newProfiles24h, likes, skips, swipes: likes + skips, matches, timeSec, avgPerUserSec };
  }

  /** Суммарное время в приложении за всё время (секунды). */
  private async timeTotalSec() {
    const agg = await this.prisma.event.aggregate({ _sum: { value: true }, where: { type: 'time' } });
    return agg._sum.value ?? 0;
  }

  /**
   * Лента последних действий за 24ч (лёгкая): объединяем то, что уже есть в БД —
   * заходы/клики (events), регистрации (profiles), лайки/мэтчи, активности/участие.
   * Каждый источник ограничен, окно 24ч, итог обрезан до 60 — без нагрузки на сервер.
   */
  private async recentActivity(since: Date) {
    const who = (name?: string | null, username?: string | null) => (username ? '@' + username : name || 'гость');
    const [events, signups, likes, matches, acts, joins] = await Promise.all([
      this.prisma.event.findMany({ where: { createdAt: { gte: since }, type: { in: ['open', 'chat_click'] } }, orderBy: { createdAt: 'desc' }, take: 60, select: { telegramId: true, type: true, createdAt: true, username: true, name: true, targetUsername: true, targetProfileId: true } }),
      this.prisma.profile.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 40, select: { name: true, username: true, createdAt: true } }),
      this.prisma.reaction.findMany({ where: { type: 'LIKE', createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 40, select: { createdAt: true, actor: { select: { name: true, username: true } }, target: { select: { name: true } } } }),
      this.prisma.match.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 30, select: { createdAt: true, userA: { select: { name: true } }, userB: { select: { name: true } } } }),
      this.prisma.activity.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 30, select: { createdAt: true, title: true, author: { select: { name: true, username: true } } } }),
      this.prisma.activityParticipant.findMany({ where: { createdAt: { gte: since } }, orderBy: { createdAt: 'desc' }, take: 30, select: { createdAt: true, profile: { select: { name: true, username: true } }, activity: { select: { title: true } } } }),
    ]);

    // Имена для events по telegramId (заход/клик).
    const tgIds = Array.from(new Set(events.map((e) => e.telegramId)));
    const profs = tgIds.length ? await this.prisma.profile.findMany({ where: { telegramId: { in: tgIds } }, select: { telegramId: true, name: true, username: true } }) : [];
    const byTg = new Map(profs.map((p) => [p.telegramId.toString(), p]));

    // Адресаты chat_click: имена по targetProfileId, чтобы показывать «с кем открыт чат».
    const targetIds = Array.from(new Set(events.map((e) => e.targetProfileId).filter((id): id is number => id != null)));
    const targetProfs = targetIds.length ? await this.prisma.profile.findMany({ where: { id: { in: targetIds } }, select: { id: true, name: true, username: true } }) : [];
    const byTargetId = new Map(targetProfs.map((p) => [p.id, p]));

    type Row = { at: Date; kind: string; who: string; text: string };
    const items: Row[] = [];
    for (const e of events) {
      const p = byTg.get(e.telegramId.toString());
      // Гость (без профиля): показываем хэндл/имя из initData, иначе tg-id — чтобы отличать людей.
      const guest = e.username ? '@' + e.username : e.name ? e.name + ' (гость)' : 'гость #' + e.telegramId.toString();
      const w = p ? who(p.name, p.username) : guest;
      let text: string;
      if (e.type === 'open') {
        text = 'зашёл в приложение';
      } else {
        // Адресат: имя по targetProfileId, фолбэк — хэндл; старые записи без адресата — как раньше.
        const tp = e.targetProfileId != null ? byTargetId.get(e.targetProfileId) : undefined;
        const target = tp ? who(tp.name, tp.username) : e.targetUsername ? '@' + e.targetUsername : null;
        text = target ? 'открыл чат с ' + target : 'открыл чат в Telegram';
      }
      items.push({ at: e.createdAt, kind: e.type === 'open' ? 'open' : 'chat', who: w, text });
    }
    for (const s of signups) items.push({ at: s.createdAt, kind: 'signup', who: who(s.name, s.username), text: 'создал профиль' });
    for (const l of likes) items.push({ at: l.createdAt, kind: 'like', who: who(l.actor?.name, l.actor?.username), text: 'лайкнул ' + (l.target?.name ?? '') });
    for (const m of matches) items.push({ at: m.createdAt, kind: 'match', who: m.userA?.name ?? '', text: 'взаимный мэтч с ' + (m.userB?.name ?? '') });
    for (const a of acts) items.push({ at: a.createdAt, kind: 'activity', who: who(a.author?.name, a.author?.username), text: 'создал активность «' + a.title + '»' });
    for (const j of joins) items.push({ at: j.createdAt, kind: 'join', who: who(j.profile?.name, j.profile?.username), text: 'вступил в «' + (j.activity?.title ?? '') + '»' });

    items.sort((x, y) => y.at.getTime() - x.at.getTime());
    return items.slice(0, 60).map((i) => ({ at: i.at.toISOString(), kind: i.kind, who: i.who, text: i.text }));
  }

  /**
   * Воронка: где отваливаются люди. Часть этапов выводим из БД
   * (профили/лайки/мэтчи), «открыл» и «написал в чат» — из лёгких событий (Event).
   */
  private async funnel(totalProfiles: number) {
    const [openers, likers, matchRows, chatters] = await Promise.all([
      this.prisma.event.findMany({ where: { type: 'open' }, distinct: ['telegramId'], select: { telegramId: true } }),
      this.prisma.reaction.findMany({ where: { type: 'LIKE' }, distinct: ['actorId'], select: { actorId: true } }),
      this.prisma.match.findMany({ select: { userAId: true, userBId: true } }),
      this.prisma.event.findMany({ where: { type: 'chat_click' }, distinct: ['telegramId'], select: { telegramId: true } }),
    ]);
    const matched = new Set<number>();
    for (const m of matchRows) {
      matched.add(m.userAId);
      matched.add(m.userBId);
    }
    return [
      { key: 'opened', label: 'Открыли приложение', count: openers.length },
      { key: 'onboarded', label: 'Создали профиль', count: totalProfiles },
      { key: 'activated', label: 'Поставили лайк', count: likers.length },
      { key: 'matched', label: 'Получили мэтч', count: matched.size },
      { key: 'chatted', label: 'Написали в чат', count: chatters.length },
    ];
  }

  /** Активность по дням за N суток: регистрации, лайки, мэтчи, открытия. */
  private async activity(days: number) {
    const now = new Date();
    const startMs = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - (days - 1) * 86_400_000;
    const start = new Date(startMs);
    const [signups, likes, matches, opens] = await Promise.all([
      this.prisma.profile.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
      this.prisma.reaction.findMany({ where: { type: 'LIKE', createdAt: { gte: start } }, select: { createdAt: true } }),
      this.prisma.match.findMany({ where: { createdAt: { gte: start } }, select: { createdAt: true } }),
      this.prisma.event.findMany({ where: { type: 'open', createdAt: { gte: start } }, select: { createdAt: true } }),
    ]);
    const key = (d: Date) => d.toISOString().slice(0, 10);
    const buckets = new Map<string, { date: string; signups: number; likes: number; matches: number; opens: number }>();
    for (let i = 0; i < days; i++) {
      const k = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10);
      buckets.set(k, { date: k, signups: 0, likes: 0, matches: 0, opens: 0 });
    }
    const bump = (rows: { createdAt: Date }[], field: 'signups' | 'likes' | 'matches' | 'opens') => {
      for (const r of rows) {
        const b = buckets.get(key(r.createdAt));
        if (b) b[field]++;
      }
    };
    bump(signups, 'signups');
    bump(likes, 'likes');
    bump(matches, 'matches');
    bump(opens, 'opens');
    return Array.from(buckets.values());
  }

  /**
   * Лента серверных ошибок (4xx/5xx) для админки. Keyset-пагинация по id:
   * before — вернуть записи старше (id < before). only — фильтр класса:
   * 'validation' (422) | 'server' (>=500) | undefined (все).
   */
  async logs(before?: number, only?: string, limit = 50) {
    const take = Math.min(Math.max(limit, 1), 100);
    const where: {
      id?: { lt: number };
      status?: number | { gte: number };
    } = {};
    if (before && Number.isFinite(before)) where.id = { lt: before };
    if (only === 'validation') where.status = 422;
    else if (only === 'server') where.status = { gte: 500 };

    const rows = await this.prisma.errorLog.findMany({
      where,
      orderBy: { id: 'desc' },
      take: take + 1,
      select: {
        id: true,
        createdAt: true,
        status: true,
        code: true,
        method: true,
        path: true,
        message: true,
        fields: true,
        telegramId: true,
        username: true,
      },
    });

    const hasMore = rows.length > take;
    const page = hasMore ? rows.slice(0, take) : rows;
    return {
      items: page.map((r) => ({
        id: r.id,
        at: r.createdAt.toISOString(),
        status: r.status,
        code: r.code,
        method: r.method,
        path: r.path,
        message: r.message,
        fields: r.fields,
        telegramId: r.telegramId != null ? r.telegramId.toString() : null,
        username: r.username,
      })),
      nextBefore: hasMore ? page[page.length - 1].id : null,
    };
  }

  /**
   * Реестр всех посетителей (бот/мини-апка), в т.ч. без профиля. Новые сверху.
   * Флаг onboarded — есть ли у telegramId профиль.
   */
  async visitors(before?: number, source?: string, limit = 100) {
    const take = Math.min(Math.max(limit, 1), 200);
    const where: { source?: string; lastSeen?: { lt: Date } } = {};
    if (source === 'app' || source === 'bot') where.source = source;
    // Курсор по времени последнего визита (ISO из nextBefore — миллисекунды).
    if (before && Number.isFinite(before)) where.lastSeen = { lt: new Date(before) };

    const rows = await this.prisma.visitor.findMany({
      where,
      orderBy: { lastSeen: 'desc' },
      take: take + 1,
      select: { telegramId: true, username: true, name: true, source: true, opens: true, firstSeen: true, lastSeen: true, nudgeCount: true, lastNudgedAt: true },
    });
    const hasMore = rows.length > take;
    const page = hasMore ? rows.slice(0, take) : rows;

    // Кто из них уже с профилем + максимальный достигнутый шаг онбординга (для гостей).
    const ids = page.map((v) => v.telegramId);
    const [profiles, stepEvents] = await Promise.all([
      ids.length ? this.prisma.profile.findMany({ where: { telegramId: { in: ids } }, select: { telegramId: true } }) : [],
      ids.length ? this.prisma.event.findMany({ where: { telegramId: { in: ids }, type: { startsWith: 'onb_step_' } }, select: { telegramId: true, type: true } }) : [],
    ]);
    const onboarded = new Set(profiles.map((p) => p.telegramId.toString()));
    const maxStep = new Map<string, number>();
    for (const e of stepEvents) {
      const n = Number(e.type.split('_').pop());
      const key = e.telegramId.toString();
      if (Number.isFinite(n) && (!maxStep.has(key) || n > (maxStep.get(key) as number))) maxStep.set(key, n);
    }

    const [total, appCount, botCount, withProfile] = await Promise.all([
      this.prisma.visitor.count(),
      this.prisma.visitor.count({ where: { source: 'app' } }),
      this.prisma.visitor.count({ where: { source: 'bot' } }),
      this.prisma.profile.count(),
    ]);

    return {
      totals: { all: total, app: appCount, bot: botCount, onboarded: withProfile, guests: Math.max(total - withProfile, 0) },
      items: page.map((v) => ({
        telegramId: v.telegramId.toString(),
        username: v.username,
        name: v.name,
        source: v.source,
        opens: v.opens,
        onboarded: onboarded.has(v.telegramId.toString()),
        // Для гостей — последний достигнутый (незавершённый) шаг анкеты; null = не начинал.
        lastStep: maxStep.get(v.telegramId.toString()) ?? null,
        firstSeen: v.firstSeen.toISOString(),
        lastSeen: v.lastSeen.toISOString(),
        nudgeCount: v.nudgeCount,
        lastNudgedAt: v.lastNudgedAt ? v.lastNudgedAt.toISOString() : null,
      })),
      nextBefore: hasMore ? page[page.length - 1].lastSeen.getTime() : null,
    };
  }

  /** Список людей: tg id, имя, username, аватар (для админ-панели). */
  async users() {
    const rows = await this.prisma.profile.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: {
        id: true,
        telegramId: true,
        username: true,
        name: true,
        photoUrl: true,
        status: true,
        createdAt: true,
      },
    });
    return rows.map((p) => ({
      id: p.id,
      telegramId: p.telegramId.toString(), // BigInt → строка для JSON
      username: p.username,
      name: p.name,
      photoUrl: p.photoUrl,
      status: p.status,
      createdAt: p.createdAt.toISOString(),
    }));
  }

  /** Ресурсы VPS + статус контейнеров (для админ-мониторинга). Все ошибки — мягкие. */
  async system() {
    const gb = (bytes: number) => Math.round((bytes / 1073741824) * 10) / 10;
    const [load, mem, fs, containers] = await Promise.all([
      si.currentLoad().catch(() => null),
      si.mem().catch(() => null),
      si.fsSize().catch(() => [] as si.Systeminformation.FsSizeData[]),
      this.dockerContainers().catch(() => [] as Array<{ name: string; state: string; status: string }>),
    ]);
    // Основной диск — с максимальным размером (обычно корневой).
    const rootFs = [...fs].sort((a, b) => b.size - a.size)[0];
    return {
      cpu: {
        loadPct: load ? Math.round(load.currentLoad) : null,
        cores: os.cpus().length,
      },
      mem: mem
        ? { usedGb: gb(mem.active), totalGb: gb(mem.total), pct: Math.round((mem.active / mem.total) * 100) }
        : null,
      disk: rootFs
        ? { usedGb: gb(rootFs.used), totalGb: gb(rootFs.size), pct: Math.round(rootFs.use) }
        : null,
      uptimeSec: Math.round(os.uptime()),
      containers,
    };
  }

  private async dockerContainers(): Promise<Array<{ name: string; state: string; status: string }>> {
    const docker = new Docker({ socketPath: '/var/run/docker.sock' });
    const list = await docker.listContainers({ all: true });
    return list
      .map((c) => ({ name: (c.Names?.[0] || '').replace(/^\//, ''), state: c.State, status: c.Status }))
      .filter((c) => c.name.startsWith('gaz'))
      .sort((a, b) => a.name.localeCompare(b.name));
  }

  /** Телеметрия реконнектов беседки за 24ч: счётчики по событиям/причинам + последние записи. */
  async voiceTelemetry() {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const [byEvent, byReason, recent] = await Promise.all([
      this.prisma.voiceTelemetry.groupBy({ by: ['event'], where: { createdAt: { gte: since } }, _count: { _all: true } }),
      this.prisma.voiceTelemetry.groupBy({
        by: ['reason'],
        where: { createdAt: { gte: since }, reason: { not: null } },
        _count: { _all: true },
      }),
      this.prisma.voiceTelemetry.findMany({ orderBy: { id: 'desc' }, take: 40 }),
    ]);
    return {
      counts24h: byEvent.map((r) => ({ event: r.event, count: r._count._all })).sort((a, b) => b.count - a.count),
      reasons24h: byReason
        .map((r) => ({ reason: r.reason as string, count: r._count._all }))
        .sort((a, b) => b.count - a.count),
      recent: recent.map((r) => ({
        at: r.createdAt.toISOString(),
        event: r.event,
        reason: r.reason,
        quality: r.quality,
        activityId: r.activityId,
        profileId: r.profileId,
      })),
    };
  }
}
