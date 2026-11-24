import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiErrorException } from '../../../common/api-error.js';
import { SessionExpiredError } from '../domain/errors.js';
import {
  AuthenticateAccessToken,
  type AuthenticatedPrincipal,
} from '../application/authenticate-access-token.js';

const BEARER = /^bearer (\S+)$/i;

export type PrincipalRequest = Request & { principal?: AuthenticatedPrincipal };

/** Authenticates `Authorization: Bearer <jwt>`: `401 session_expired` past a lifetime limit, else `401 session_invalid` (ADR-010, D-01-24). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authenticate: AuthenticateAccessToken) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PrincipalRequest>();
    const token = BEARER.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new ApiErrorException(401, 'session_invalid');

    try {
      request.principal = await this.authenticate.execute(token);
    } catch (error) {
      throw new ApiErrorException(
        401,
        error instanceof SessionExpiredError
          ? 'session_expired'
          : 'session_invalid',
      );
    }
    return true;
  }
}
