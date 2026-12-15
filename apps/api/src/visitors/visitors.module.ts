import { Module } from '@nestjs/common';
import { VisitorsService } from './visitors.service';

/** Реестр посетителей — используется events (мини-апка) и telegram (/start в боте). */
@Module({
  providers: [VisitorsService],
  exports: [VisitorsService],
})
export class VisitorsModule {}
