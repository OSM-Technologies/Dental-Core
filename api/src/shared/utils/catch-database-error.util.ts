import { InternalServerErrorException } from '@nestjs/common';

import { ErrorCode } from 'src/shared/enums';
import { DatabaseError } from 'src/shared/types';

export const catchDatabaseError = (databaseError: DatabaseError): never => {
  const error = databaseError || {
    error: ErrorCode.DATABASE_ERROR,
    exception: InternalServerErrorException,
  };

  throw new error.exception(error.error);
};
