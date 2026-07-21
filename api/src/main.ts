import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';
import type { NestExpressApplication } from '@nestjs/platform-express';

import { AppModule } from './app.module';
import { ConfigService } from './config/config.service';
import { PrismaExceptionFilter } from './infrastructure/database/prisma/prisma-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(helmet());

  const config = app.get(ConfigService);
  const corsOrigin = config.get('app.corsOrigin');
  app.enableCors(corsOrigin ? { origin: corsOrigin, credentials: true } : { origin: false });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));
  app.useGlobalFilters(new PrismaExceptionFilter());

  const port = config.get('app.port');

  await app.listen(port, '0.0.0.0');
}

void bootstrap();
