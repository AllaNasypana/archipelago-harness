import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedPrincipal } from '../application/authenticate-access-token.js';
import type { PrincipalRequest } from './session.guard.js';

/** The principal the `SessionGuard` attached; use only on guarded routes. */
export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedPrincipal =>
    context.switchToHttp().getRequest<PrincipalRequest>()
      .principal as AuthenticatedPrincipal,
);
