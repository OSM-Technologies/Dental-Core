import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';

import { PrismaExceptionFilter } from './prisma-exception.filter';

describe('PrismaExceptionFilter', () => {
  let filter: PrismaExceptionFilter;

  beforeEach(() => {
    filter = new PrismaExceptionFilter();
  });

  it('P2002 → ConflictException', () => {
    const error = new PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '7.8.0',
    });
    expect(() => filter.catch(error)).toThrow(ConflictException);
  });

  it('P2025 → NotFoundException', () => {
    const error = new PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '7.8.0',
    });
    expect(() => filter.catch(error)).toThrow(NotFoundException);
  });

  it('P2003 → ConflictException', () => {
    const error = new PrismaClientKnownRequestError('Foreign key constraint', {
      code: 'P2003',
      clientVersion: '7.8.0',
    });
    expect(() => filter.catch(error)).toThrow(ConflictException);
  });

  it('Generic Error → passes through (re-throws)', () => {
    const error = new PrismaClientKnownRequestError('Generic error', {
      code: 'P9999' as any,
      clientVersion: '7.8.0',
    });
    try {
      filter.catch(error);
      fail('Expected error to be thrown');
    } catch (e) {
      expect(e).toBe(error);
    }
  });

  it('Non-Prisma error → passes through', () => {
    const error = new Error('Not a Prisma error') as any;
    try {
      filter.catch(error);
      fail('Expected error to be thrown');
    } catch (e) {
      expect(e).toBe(error);
    }
  });

  it('P2002 with target info', () => {
    const error = new PrismaClientKnownRequestError('Unique constraint', {
      code: 'P2002',
      clientVersion: '7.8.0',
      meta: { target: ['email'] },
    });
    expect(() => filter.catch(error)).toThrow(ConflictException);
  });
});
