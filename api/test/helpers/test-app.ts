import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { Request, Response, NextFunction } from 'express';
import { AppModule } from '../../src/app.module';
import { PrismaExceptionFilter } from '../../src/infrastructure/database/prisma/prisma-exception.filter';

const setFakeIp = (req: Request, _res: Response, next: NextFunction) => {
  if (!req.ip) (req as unknown as Record<string, unknown>).ip = '127.0.0.1';
  next();
};

export async function createTestApp(): Promise<INestApplication> {
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();
  app.use(setFakeIp);
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );
  app.useGlobalFilters(new PrismaExceptionFilter());
  await app.init();
  return app;
}
