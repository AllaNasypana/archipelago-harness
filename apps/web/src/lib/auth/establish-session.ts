import 'server-only';
import type { SignInResponse } from '@archipelago/api-client';
import { subjectOf } from './access-token';
import { createSession } from './session';

/** Turns fresh api credentials into a BFF session; `false` on any failure, never throws or logs. */
export async function establishSession(credentials: SignInResponse): Promise<boolean> {
  try {
    const { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt } = credentials;
    const userId = subjectOf(accessToken);
    const expiresAt = new Date(sessionExpiresAt);
    const accessExpiresAt = new Date(accessTokenExpiresAt);
    if (
      userId === null ||
      Number.isNaN(expiresAt.getTime()) ||
      Number.isNaN(accessExpiresAt.getTime())
    ) {
      return false;
    }
    await createSession({
      userId,
      accessToken,
      refreshToken,
      accessTokenExpiresAt: accessExpiresAt,
      expiresAt,
    });
    return true;
  } catch {
    return false;
  }
}
