import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody — для проверки подписи LiveKit-webhook (SPEC-VOICE-01 SR-39).
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });
  // LiveKit шлёт webhook с content-type application/webhook+json — парсим его как JSON тоже.
  app.useBodyParser('json', { type: ['application/json', 'application/webhook+json'] });
  app.setGlobalPrefix('api/v1');
  // Глобальный фильтр ошибок регистрируется через APP_FILTER в AppModule
  // (нужен DI для записи ошибок в error_logs).

  // OpenAPI 3.1 — контракт SPEC-API-01 (contracts/studconnect-openapi.yaml)
  const config = new DocumentBuilder()
    .setTitle('gaz API')
    .setDescription('REST API мини-аппа «gaz» (SPEC-API-01)')
    .setVersion('v1')
    .addApiKey({ type: 'apiKey', in: 'header', name: 'Authorization' }, 'tma')
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/v1/docs', app, document);

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  console.log(`gaz api listening on :${port}`);
}

bootstrap();
