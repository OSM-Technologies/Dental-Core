import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';
import { PrismaExceptionFilter } from './infrastructure/database/prisma/prisma-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.enableCors();

  app.useGlobalFilters(new PrismaExceptionFilter());

  const config = app.get(ConfigService);
  const port = config.get('app.port');

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
