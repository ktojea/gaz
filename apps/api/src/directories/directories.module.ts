import { Module } from '@nestjs/common';
import { DirectoriesService } from './directories.service';
import { DirectoriesController } from './directories.controller';
import { TmaAuthGuard } from '../auth/tma-auth.guard';

@Module({
  controllers: [DirectoriesController],
  providers: [DirectoriesService, TmaAuthGuard],
  exports: [DirectoriesService],
})
export class DirectoriesModule {}
