import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import { ApiSecurity, ApiTags } from '@nestjs/swagger';
import { z } from 'zod';
import { TmaAuthGuard } from '../auth/tma-auth.guard';
import { CurrentAuth } from '../auth/current-user.decorator';
import type { AuthContext } from '../auth/auth-context';
import { ZodPipe } from '../common/zod.pipe';
import { FeedbackService } from './feedback.service';

/** Тело обращения. Доступно любому аутентифицированному (в т.ч. гостю). */
const FeedbackWriteSchema = z.object({
  message: z.string().trim().min(1, 'Опишите проблему').max(2000),
});
type FeedbackWriteInput = z.infer<typeof FeedbackWriteSchema>;

@ApiTags('feedback')
@ApiSecurity('tma')
@Controller('feedback')
@UseGuards(TmaAuthGuard)
export class FeedbackController {
  constructor(private readonly svc: FeedbackService) {}

  @Post()
  @HttpCode(201)
  submit(@CurrentAuth() auth: AuthContext, @Body(new ZodPipe(FeedbackWriteSchema)) body: FeedbackWriteInput) {
    return this.svc.submit(auth, body.message);
  }
}
