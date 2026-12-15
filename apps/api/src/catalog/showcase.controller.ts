import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { CatalogService } from './catalog.service';

/** Витрина для велком-экрана онбординга. Доступна гостю (только TmaAuthGuard, без онбординга). */
@ApiTags('catalog')
@ApiSecurity('tma')
@Controller('catalog')
@UseGuards(TmaAuthGuard)
export class ShowcaseController {
  constructor(private readonly svc: CatalogService) {}

  @Get('showcase')
  showcase() {
    return this.svc.showcase();
  }
}
