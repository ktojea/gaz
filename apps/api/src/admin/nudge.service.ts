import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

export interface NudgeFilter {
  audience?: string; // 'guests' (без профиля, по умолч.) | 'onboarded' (с профилем) | 'all' (все посетители)
  source?: string; // 'app' | 'bot' | undefined (все)
  sinceDays?: number; // учитывать только зашедших за последние N дней (по lastSeen)
  step?: string; // 'none' (не начал онбординг) | '1'..'10' (дошёл минимум до шага N) | undefined (любой)
  q?: string; // поиск по имени / @username / telegram id
}

const LIST_CAP = 500; // максимум строк в предпросмотре списка (счётчик считается точно)

/**
 * Ручной «дожим» гостей (посетители без профиля) из админки.
 * Отправка идёт ТОЛЬКО по явному вызову из дашборда и по явному списку id.
 * Кому бот не может написать (не нажимал /start и не давал доступ) — «не доставлено».
 */
@Injectable()
export class NudgeService {
  private readonly logger = new Logger('Nudge');

  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Гости под фильтр: посетители без профиля, с рассчитанным последним шагом онбординга.
   * Фильтр по этапу: 'none' — не начинали; '1'..'10' — дошли минимум до шага N.
   */
  private async guests(filter: NudgeFilter) {
    const where: { source?: string; lastSeen?: { gte: Date } } = {};
    if (filter.source === 'app' || filter.source === 'bot') where.source = filter.source;
    if (filter.sinceDays && filter.sinceDays > 0) {
      where.lastSeen = { gte: new Date(Date.now() - filter.sinceDays * 86_400_000) };
    }
    const [visitors, profiles] = await Promise.all([
      this.prisma.visitor.findMany({
        where,
        orderBy: { lastSeen: 'desc' },
        select: { telegramId: true, username: true, name: true, source: true, lastSeen: true, nudgeCount: true, lastNudgedAt: true },
      }),
      this.prisma.profile.findMany({ select: { telegramId: true } }),
    ]);
    const withProfile = new Set(profiles.map((p) => p.telegramId.toString()));
    const audience = filter.audience || 'guests';
    let base = visitors.filter((v) => {
      const has = withProfile.has(v.telegramId.toString());
      if (audience === 'onboarded') return has;
      if (audience === 'all') return true;
      return !has; // 'guests'
    });

    // Поиск по имени / @username / telegram id.
    const q = (filter.q || '').trim().toLowerCase().replace(/^@/, '');
    if (q) {
      base = base.filter((v) =>
        (v.name || '').toLowerCase().includes(q) ||
        (v.username || '').toLowerCase().includes(q) ||
        v.telegramId.toString().includes(q),
      );
    }

    // Последний шаг онбординга по каждому гостю.
    const ids = base.map((g) => g.telegramId);
    const stepEvents = ids.length
      ? await this.prisma.event.findMany({ where: { telegramId: { in: ids }, type: { startsWith: 'onb_step_' } }, select: { telegramId: true, type: true } })
      : [];
    const maxStep = new Map<string, number>();
    for (const e of stepEvents) {
      const n = Number(e.type.split('_').pop());
      const key = e.telegramId.toString();
      if (Number.isFinite(n) && (!maxStep.has(key) || n > (maxStep.get(key) as number))) maxStep.set(key, n);
    }

    let out = base.map((g) => ({
      ...g,
      lastStep: maxStep.get(g.telegramId.toString()) ?? null,
      onboarded: withProfile.has(g.telegramId.toString()),
    }));

    // Фильтр по этапу.
    if (filter.step === 'none') {
      out = out.filter((g) => g.lastStep == null);
    } else if (filter.step && /^\d+$/.test(filter.step)) {
      const n = Number(filter.step);
      out = out.filter((g) => g.lastStep != null && (g.lastStep as number) >= n);
    }
    return out;
  }

  /** Предпросмотр: точное число + список получателей (до 500 строк) с деталями и этапом. */
  async preview(filter: NudgeFilter) {
    const list = await this.guests(filter);
    const page = list.slice(0, LIST_CAP);
    return {
      count: list.length,
      shown: page.length,
      items: page.map((g) => ({
        telegramId: g.telegramId.toString(),
        username: g.username,
        name: g.name,
        source: g.source,
        lastSeen: g.lastSeen.toISOString(),
        nudgeCount: g.nudgeCount,
        lastNudgedAt: g.lastNudgedAt ? g.lastNudgedAt.toISOString() : null,
        lastStep: g.lastStep,
        onboarded: g.onboarded,
      })),
    };
  }

  /** Свежая обратная связь по кнопкам дожима + агрегаты по причинам «не интересно». */
  async feedback(limit = 100) {
    const take = Math.min(Math.max(limit, 1), 300);
    const [rows, boringGroups, problems, boringTotal] = await Promise.all([
      this.prisma.nudgeFeedback.findMany({ orderBy: { id: 'desc' }, take, select: { id: true, telegramId: true, username: true, name: true, kind: true, reason: true, text: true, resolved: true, resolvedAt: true, createdAt: true } }),
      this.prisma.nudgeFeedback.groupBy({ by: ['reason'], where: { kind: 'boring' }, _count: { _all: true } }),
      this.prisma.nudgeFeedback.count({ where: { kind: 'problem' } }),
      this.prisma.nudgeFeedback.count({ where: { kind: 'boring' } }),
    ]);
    return {
      totals: { problems, boring: boringTotal },
      reasons: boringGroups.map((g) => ({ reason: g.reason, count: g._count._all })).sort((a, b) => b.count - a.count),
      items: rows.map((r) => ({
        id: r.id,
        telegramId: r.telegramId.toString(),
        username: r.username,
        name: r.name,
        kind: r.kind,
        reason: r.reason,
        text: r.text,
        resolved: r.resolved,
        resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
        at: r.createdAt.toISOString(),
      })),
    };
  }

  /**
   * Отметить проблему решённой: уведомляем пользователя в боте и помечаем resolved.
   * Возвращает {ok, sent} — sent=false, если боту не удалось написать (заблокирован и т.п.).
   */
  async resolveProblem(id: number): Promise<{ ok: boolean; sent: boolean }> {
    const fb = await this.prisma.nudgeFeedback.findUnique({ where: { id } });
    if (!fb || fb.kind !== 'problem') return { ok: false, sent: false };

    const res = await this.notifications.sendNudge(
      fb.telegramId.toString(),
      'Привет! Проблему, о которой ты писал в gaz, починили — загляни, теперь всё должно работать.',
    );
    await this.prisma.nudgeFeedback.update({ where: { id }, data: { resolved: true, resolvedAt: new Date() } }).catch(() => undefined);
    return { ok: true, sent: res.ok };
  }

  /**
   * Рассылка дожима по ЯВНОМУ списку telegramId (те, кого админ выбрал в списке).
   * Чанки по 20 параллельно; успешным инкрементим nudgeCount и обновляем lastNudgedAt.
   */
  async run(message: string, telegramIds: string[], withFeedback = false) {
    const text = (message || '').trim();
    const ids = Array.from(new Set((telegramIds || []).map((s) => String(s)).filter(Boolean)));
    if (!text || !ids.length) return { total: 0, sent: 0, failed: 0, failures: [] as Array<{ telegramId: string; reason: string }> };

    let sent = 0;
    const failures: Array<{ telegramId: string; reason: string }> = [];
    const now = new Date();

    for (let i = 0; i < ids.length; i += 20) {
      const chunk = ids.slice(i, i + 20);
      await Promise.all(
        chunk.map(async (id) => {
          let tid: bigint;
          try {
            tid = BigInt(id);
          } catch {
            failures.push({ telegramId: id, reason: 'некорректный id' });
            return;
          }
          const res = await this.notifications.sendNudge(id, text, withFeedback);
          if (res.ok) {
            sent++;
            await this.prisma.visitor
              .update({ where: { telegramId: tid }, data: { nudgeCount: { increment: 1 }, lastNudgedAt: now } })
              .catch(() => undefined);
          } else {
            failures.push({ telegramId: id, reason: res.error || 'не доставлено' });
          }
        }),
      );
    }

    this.logger.log(`Дожим: выбрано ${ids.length}, доставлено ${sent}, не доставлено ${failures.length}`);
    return { total: ids.length, sent, failed: failures.length, failures };
  }
}
