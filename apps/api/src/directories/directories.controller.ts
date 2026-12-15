import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { ApiError } from '../common/api-error';
import { DirectoriesService } from './directories.service';

/** Справочники доступны любому аутентифицированному (в т.ч. гостю на онбординге). */
@ApiTags('directories')
@ApiSecurity('tma')
@Controller('directories')
@UseGuards(TmaAuthGuard)
export class DirectoriesController {
  constructor(private readonly svc: DirectoriesService) {}

  @Get('universities')
  universities(@Query('q') q?: string) {
    return this.svc.universities(q);
  }

  @Get('directions')
  directions(@Query('universityId') universityId?: string, @Query('q') q?: string) {
    return this.svc.directions(this.reqId(universityId, 'universityId'), q);
  }

  @Get('campuses')
  campuses(@Query('universityId') universityId?: string, @Query('q') q?: string) {
    return this.svc.campuses(this.reqId(universityId, 'universityId'), q);
  }

  @Get('interests')
  interests(@Query('q') q?: string) {
    return this.svc.interests(q);
  }

  @Get('skills')
  skills(@Query('q') q?: string) {
    return this.svc.skills(q);
  }

  @Get('looking-for')
  lookingFor() {
    return this.svc.lookingFor();
  }

  @Get('can-help')
  canHelp() {
    return this.svc.canHelp();
  }

  private reqId(value: string | undefined, field: string): number {
    const n = Number(value);
    if (!Number.isInteger(n) || n <= 0) {
      throw ApiError.validation('Некорректный параметр', { [field]: 'Обязателен и должен быть числом' });
    }
    return n;
  }
}
