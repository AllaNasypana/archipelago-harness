import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import type { Request } from 'express';
import { ApiErrorException } from '../../../common/api-error.js';
import {
  AuthenticateAccessToken,
  type AuthenticatedPrincipal,
} from '../application/authenticate-access-token.js';

const BEARER = /^bearer (\S+)$/i;

export type PrincipalRequest = Request & { principal?: AuthenticatedPrincipal };

/** Authenticates `Authorization: Bearer <jwt>`; any failure is `401 session_invalid` (ADR-010). */
@Injectable()
export class SessionGuard implements CanActivate {
  constructor(private readonly authenticate: AuthenticateAccessToken) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PrincipalRequest>();
    const token = BEARER.exec(request.headers.authorization ?? '')?.[1];
    if (!token) throw new ApiErrorException(401, 'session_invalid');

    try {
      request.principal = await this.authenticate.execute(token);
    } catch {
      throw new ApiErrorException(401, 'session_invalid');
    }
    return true;
  }
}
