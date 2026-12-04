import 'server-only';

export interface NewSession {
  userId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  expiresAt: Date;
}

export interface SessionCredentials {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date | null;
}

export interface RenewedCredentials {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
}

export type SessionLookup =
  { state: 'absent' } | { state: 'ended' } | { state: 'active'; credentials: SessionCredentials };
