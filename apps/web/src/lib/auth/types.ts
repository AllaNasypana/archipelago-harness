import 'server-only';

export interface NewSession {
  userId: string;
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresAt: Date;
  expiresAt: Date;
}

/** What the rest of the app may see of a session: never a credential. */
export interface SessionView {
  userId: string;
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
