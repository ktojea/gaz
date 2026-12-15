import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ApiError } from '../common/api-error';

/** Чтение справочников для клиента (SR-06–SR-09). Только isActive=true (ФТ-018). */
@Injectable()
export class DirectoriesService {
  constructor(private readonly prisma: PrismaService) {}

  universities(q?: string) {
    return this.prisma.university.findMany({
      where: { isActive: true, ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}) },
      select: { id: true, name: true, abbreviation: true },
      orderBy: { name: 'asc' },
    });
  }

  async directions(universityId: number, q?: string) {
    await this.ensureUniversity(universityId);
    return this.prisma.direction.findMany({
      where: {
        isActive: true,
        universityId,
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  async campuses(universityId: number, q?: string) {
    await this.ensureUniversity(universityId);
    return this.prisma.campus.findMany({
      where: {
        isActive: true,
        universityId,
        ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}),
      },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  interests(q?: string) {
    return this.tagList('interest', q);
  }
  skills(q?: string) {
    return this.tagList('skill', q);
  }
  lookingFor() {
    return this.prisma.lookingFor.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }
  canHelp() {
    return this.prisma.canHelp.findMany({
      where: { isActive: true },
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  }

  private tagList(kind: 'interest' | 'skill', q?: string) {
    const where = { isActive: true, ...(q ? { name: { contains: q, mode: 'insensitive' as const } } : {}) };
    const args = { where, select: { id: true, name: true }, orderBy: { name: 'asc' as const } };
    return kind === 'interest' ? this.prisma.interest.findMany(args) : this.prisma.skill.findMany(args);
  }

  private async ensureUniversity(universityId: number) {
    const exists = await this.prisma.university.findFirst({
      where: { id: universityId, isActive: true },
      select: { id: true },
    });
    if (!exists) throw ApiError.validation('Вуз не найден', { universityId: 'Не существует или скрыт' });
  }
}
