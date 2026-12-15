import { Module } from '@nestjs/common';
import { TmaAuthGuard } from './tma-auth.guard';
import { OnboardedGuard } from './onboarded.guard';
import { AuthController } from './auth.controller';
import { ProfileModule } from '../profile/profile.module';

@Module({
  imports: [ProfileModule],
  controllers: [AuthController],
  providers: [TmaAuthGuard, OnboardedGuard],
  exports: [TmaAuthGuard, OnboardedGuard],
})
export class AuthModule {}
