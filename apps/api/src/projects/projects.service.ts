import { Injectable } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import type { ProjectApplyInput, ProjectCreateInput, ProjectListQuery, ProjectReportInput } from '@gaz/shared';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { ApiError } from '../common/api-error';
import { encodeCursor, decodeCursor } from '../common/cursor';

const AUTHOR_SELECT = {
  select: {
    id: true,
    name: true,
    username: true,
    photoUrl: true,
    university: { select: { id: true, name: true, abbreviation: true } },
  },
} as const;

const APPLICANT_SELECT = {
  select: { id: true, name: true, username: true, photoUrl: true, university: { select: { id: true, name: true, abbreviation: true } } },
} as const;

const MAX_ACTIVE_PER_AUTHOR = 8;

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Автор доступен зрителю (не скрыт/бан/блок). Свои проекты — всегда видно. */
  private authorVisibleOr(viewerId: number): Prisma.ProjectWhereInput {
    return {
      OR: [
        { authorId: viewerId },
        {
          author: {
            status: { notIn: ['HIDDEN', 'BANNED'] },
            blocksAgainst: { none: { blockerId: viewerId } },
            blocksMade: { none: { targetId: viewerId } },
          },
        },
      ],
    };
  }

  async create(authorId: number, input: ProjectCreateInput) {
    const active = await this.prisma.project.count({ where: { authorId, closed: false } });
    if (active >= MAX_ACTIVE_PER_AUTHOR) {
      throw ApiError.conflict(`Можно вести не более ${MAX_ACTIVE_PER_AUTHOR} открытых проектов`);
    }
    const deadline = input.deadline ? new Date(input.deadline) : null;
    const created = await this.prisma.project.create({
      data: {
        authorId,
        title: input.title,
        about: input.about,
        category: input.category,
        stage: input.stage,
        roles: input.roles,
        links: input.links ?? [],
        deadline,
      },
      select: { id: true },
    });
    return this.detail(authorId, created.id);
  }

  /** Лента проектов (открытые и закрытые — закрытые помечаются), keyset по createdAt DESC. */
  async list(viewerId: number, q: ProjectListQuery) {
    const cursor = decodeCursor(q.cursor);
    // Общая лента — только открытые наборы; закрытые уходят в архив («Мои проекты»).
    const and: Prisma.ProjectWhereInput[] = [this.authorVisibleOr(viewerId), { closed: false }];
    if (q.category) and.push({ category: q.category });
    if (q.stage) and.push({ stage: q.stage });
    if (q.role) and.push({ roles: { has: q.role } });

    const authorWhere: Prisma.ProfileWhereInput = {};
    if (q.universityId !== undefined) authorWhere.universityId = q.universityId;
    if (q.mine) {
      const me = await this.prisma.profile.findUnique({ where: { id: viewerId }, select: { universityId: true } });
      if (me) authorWhere.universityId = me.universityId;
    }
    if (Object.keys(authorWhere).length) and.push({ author: authorWhere });

    // total — счётчик под текущими фильтрами (без пагинации): для бейджа в таб-баре.
    const total = await this.prisma.project.count({ where: { AND: and } });

    if (cursor) {
      and.push({
        OR: [{ createdAt: { lt: cursor.createdAt } }, { createdAt: cursor.createdAt, id: { lt: cursor.id } }],
      });
    }

    const rows = await this.prisma.project.findMany({
      where: { AND: and },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { applications: true } },
        applications: { where: { applicantId: viewerId }, select: { applicantId: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: q.limit + 1,
    });

    const hasMore = rows.length > q.limit;
    const items = hasMore ? rows.slice(0, q.limit) : rows;
    const last = items[items.length - 1];
    const nextCursor = hasMore && last ? encodeCursor({ createdAt: last.createdAt, id: last.id }) : null;
    return { items: items.map((p) => this.toCard(p, viewerId)), nextCursor, total };
  }

  async mine(viewerId: number) {
    const rows = await this.prisma.project.findMany({
      where: { OR: [{ authorId: viewerId }, { applications: { some: { applicantId: viewerId } } }] },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { applications: true } },
        applications: { where: { applicantId: viewerId }, select: { applicantId: true } },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 100,
    });
    return rows.map((p) => this.toCard(p, viewerId));
  }

  /** Детальная карточка. Список откликов виден ТОЛЬКО автору (приватность). */
  async detail(viewerId: number, id: number) {
    const p = await this.prisma.project.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      include: {
        author: AUTHOR_SELECT,
        _count: { select: { applications: true } },
        applications: { orderBy: { createdAt: 'asc' }, include: { applicant: APPLICANT_SELECT } },
      },
    });
    if (!p) throw ApiError.notFound('Проект недоступен');
    const isMine = p.authorId === viewerId;
    const applied = p.applications.some((a) => a.applicantId === viewerId);
    return {
      ...this.toCardBase(p, viewerId, applied),
      // Отклики отдаём только автору; остальным — пустой список + счётчик.
      applications: isMine
        ? p.applications.map((a) => ({ applicant: a.applicant, message: a.message ?? null, createdAt: a.createdAt.toISOString() }))
        : [],
    };
  }

  async apply(viewerId: number, id: number, input: ProjectApplyInput) {
    const p = await this.prisma.project.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      select: { id: true, authorId: true, closed: true },
    });
    if (!p) throw ApiError.notFound('Проект недоступен');
    if (p.authorId === viewerId) throw ApiError.conflict('Это твой проект');
    if (p.closed) throw ApiError.conflict('Набор в проект закрыт');
    await this.prisma.projectApplication.upsert({
      where: { projectId_applicantId: { projectId: id, applicantId: viewerId } },
      create: { projectId: id, applicantId: viewerId, message: input.message?.trim() || null },
      update: { message: input.message?.trim() || null },
    });
    return this.detail(viewerId, id);
  }

  async withdraw(viewerId: number, id: number): Promise<void> {
    await this.prisma.projectApplication.deleteMany({ where: { projectId: id, applicantId: viewerId } });
  }

  async setClosed(viewerId: number, id: number, closed: boolean) {
    const p = await this.prisma.project.findUnique({ where: { id }, select: { authorId: true } });
    if (!p) throw ApiError.notFound('Проект не найден');
    if (p.authorId !== viewerId) throw ApiError.forbidden('Только автор может закрыть набор');
    await this.prisma.project.update({ where: { id }, data: { closed } });
    return this.detail(viewerId, id);
  }

  async remove(viewerId: number, id: number): Promise<void> {
    const p = await this.prisma.project.findUnique({ where: { id }, select: { authorId: true } });
    if (!p) throw ApiError.notFound('Проект не найден');
    if (p.authorId !== viewerId) throw ApiError.forbidden('Можно удалить только свой проект');
    await this.prisma.project.delete({ where: { id } });
  }

  async report(viewerId: number, id: number, input: ProjectReportInput) {
    const p = await this.prisma.project.findFirst({
      where: { AND: [{ id }, this.authorVisibleOr(viewerId)] },
      include: { author: { select: { name: true, username: true, telegramId: true } } },
    });
    if (!p) throw ApiError.notFound('Проект недоступен');
    const reason = input.reason.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    await this.notifications.notifyAdmin(
      `🚩 <b>Жалоба на проект</b> #${p.id}\n«${p.title}» — автор ${p.author.name}${p.author.username ? ' @' + p.author.username : ''} (tg ${p.author.telegramId})\n\nПричина: ${reason}`,
    );
    return { ok: true };
  }

  // ─── Проекции ───
  private toCardBase(p: any, viewerId: number, applied: boolean) {
    return {
      id: p.id,
      title: p.title,
      about: p.about,
      category: p.category,
      stage: p.stage,
      roles: p.roles ?? [],
      links: p.links ?? [],
      deadline: p.deadline ? p.deadline.toISOString() : null,
      closed: p.closed,
      createdAt: p.createdAt.toISOString(),
      applicationsCount: p._count?.applications ?? 0,
      applied,
      isMine: p.authorId === viewerId,
      author: p.author,
    };
  }

  private toCard(p: any, viewerId: number) {
    const applied = Array.isArray(p.applications) && p.applications.some((a: any) => a.applicantId === viewerId);
    return this.toCardBase(p, viewerId, applied);
  }
}
