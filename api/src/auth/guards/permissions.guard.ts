import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
  Optional,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import {
  REQUIRED_ANY_PERMISSIONS_KEY,
  REQUIRED_PERMISSIONS_KEY,
} from '../decorators/required-permissions.decorator';
import type { JwtPayload } from '../decorators/current-user.decorator';
import { AuthorizationService } from '../authorization.service';

interface GqlRequest {
  user?: JwtPayload;
}

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    @Optional()
    private readonly authorizationService?: AuthorizationService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredAll =
      this.reflector.getAllAndOverride<string[]>(
        REQUIRED_PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];
    const requiredAny =
      this.reflector.getAllAndOverride<string[]>(
        REQUIRED_ANY_PERMISSIONS_KEY,
        [context.getHandler(), context.getClass()],
      ) ?? [];

    if (requiredAll.length === 0 && requiredAny.length === 0) {
      return true;
    }

    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext<{ req: GqlRequest }>().req;
    const user = req.user;

    if (!user) {
      throw new ForbiddenException('No user context found');
    }

    if (!this.authorizationService) {
      throw new ForbiddenException('Authorization service unavailable');
    }

    const access = await this.authorizationService.getEffectiveAccess(user.sub);
    if (!access.isActive) {
      throw new ForbiddenException('User is not active');
    }

    user.roles = access.roles;
    user.permissions = access.permissions;
    user.clinicId = access.clinicId;

    const hasAll = requiredAll.every((perm) =>
      access.permissions.includes(perm),
    );
    const hasAny =
      requiredAny.length === 0 ||
      requiredAny.some((perm) => access.permissions.includes(perm));

    if (!hasAll || !hasAny) {
      const missing = [...requiredAll, ...requiredAny].filter(
        (permission) => !access.permissions.includes(permission),
      );
      throw new ForbiddenException(
        `Missing required permissions: ${missing.join(', ')}`,
      );
    }

    return true;
  }
}
