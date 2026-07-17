import { HttpException } from '@nestjs/common';

import { ErrorCode } from 'src/shared/enums';

export type DatabaseError = {
  error: ErrorCode;
  exception: new (message: string) => HttpException;
};

export type ErrorHandler<T extends string> = Record<T, DatabaseError>;
