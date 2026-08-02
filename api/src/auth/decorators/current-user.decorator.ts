export interface JwtPayload {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
  clinicId?: string | null;
}

interface GqlRequest {
  user?: JwtPayload;
  headers?: Record<string, string>;
}

import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): JwtPayload => {
    const ctx = GqlExecutionContext.create(context);
    const req = ctx.getContext<{ req: GqlRequest }>().req;
    return req.user as JwtPayload;
  },
);
