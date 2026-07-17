import {
  Catch,
  ConflictException,
  ExceptionFilter,
  NotFoundException,
} from '@nestjs/common';

import { PrismaClientKnownRequestError } from 'src/generated/prisma/internal/prismaNamespace';
import { ErrorCode } from 'src/shared/enums';
import type { ErrorHandler } from 'src/shared/types';
import { catchDatabaseError } from 'src/shared/utils';

type PrismaErrorCode = 'P2002' | 'P2025' | 'P2003';

const handlers: ErrorHandler<PrismaErrorCode> = {
  P2002: {
    error: ErrorCode.DATABASE_UNIQUE_CONSTRAINT,
    exception: ConflictException,
  },
  P2025: {
    error: ErrorCode.DATABASE_RECORD_NOT_FOUND,
    exception: NotFoundException,
  },
  P2003: {
    error: ErrorCode.DATABASE_FOREIGN_KEY_CONSTRAINT,
    exception: ConflictException,
  },
};

@Catch(PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: PrismaClientKnownRequestError) {
    catchDatabaseError(handlers[exception.code as PrismaErrorCode]);
  }
}
