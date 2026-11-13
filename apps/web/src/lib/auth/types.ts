import 'server-only';

export interface NewSession {
  userId: string;
  accessToken: string;
  refreshToken: string;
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
}
