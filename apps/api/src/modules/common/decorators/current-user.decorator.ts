import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUser } from '@ledgerx/shared';

export interface AuthenticatedUserContext extends AuthUser {
  sessionId: string;
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthenticatedUserContext => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUserContext }>();
    if (!request.user) {
      throw new Error('Authenticated user missing on request');
    }
    return request.user;
  },
);
