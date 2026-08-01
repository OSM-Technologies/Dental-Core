import {
  Catch,
  ConflictException,
  ExceptionFilter,
  NotFoundException,
} from '@nestjs/common';

import { PrismaClientKnownRequestError } from 'src/generated/prisma/internal/prismaNamespace';

type PrismaErrorCode = 'P2002' | 'P2025' | 'P2003';

const messages: Record<PrismaErrorCode, string> = {
  P2002: 'A record with the same unique value already exists.',
  P2025: 'The requested record was not found.',
  P2003: 'The operation could not be completed because a related record is missing.',
};

@Catch(PrismaClientKnownRequestError)
export class PrismaExceptionFilter implements ExceptionFilter {
  catch(exception: PrismaClientKnownRequestError) {
    const code = exception.code as PrismaErrorCode;

    switch (code) {
      case 'P2002':
        throw new ConflictException(messages.P2002);
      case 'P2025':
        throw new NotFoundException(messages.P2025);
      case 'P2003':
        throw new ConflictException(messages.P2003);
      default:
        throw exception;
    }
  }
}
