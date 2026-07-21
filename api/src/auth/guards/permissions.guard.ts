import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { REQUIRED_PERMISSIONS_KEY } from '../decorators/required-permissions.decorator';
import type { JwtPayload } from '../decorators/current-user.decorator';

interface GqlRequest {
  user?: JwtPayload;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.get<string[]>(
      REQUIRED_PERMISSIONS_KEY,
      context.getHandler(),
    );

    if (!required || required.length === 0) {
      return true;
    }

    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext<{ req: GqlRequest }>().req;
    const user = req.user;

    if (!user) {
      throw new ForbiddenException('No user context found');
    }

    if (user.permissions.includes('*')) {
      return true;
    }

    const hasAll = required.every((perm) => user.permissions.includes(perm));

    if (!hasAll) {
      throw new ForbiddenException(
        `Missing required permissions: ${required.join(', ')}`,
      );
    }

    return true;
  }
}
