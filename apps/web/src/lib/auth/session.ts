import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import {
  deleteLockedSession,
  deleteSessionByHash,
  findSessionByHash,
  insertSession,
  type SessionRow,
  withLockedSession,
} from '@/lib/db/session-repository';
import { COOKIE_GRACE_SECONDS, MAX_SESSION_SECONDS, SESSION_COOKIE } from './constants';
import { needsRenewal } from './renewal';
import { clearBannerDismissed } from './unverified-banner-cookie';
import { clearSessionCookie, setSessionCookie } from './session-cookie';
import { hashSessionId, isWellFormedSessionId, newSessionId } from './session-id';
import type {
  NewSession,
  RenewedCredentials,
  SessionCredentials,
  SessionLookup,
  SessionView,
} from './types';

type CookieJar = Awaited<ReturnType<typeof cookies>>;

/** The hash of the cookie's identifier, or `null` when absent or malformed (no database call). */
function currentHash(store: CookieJar): string | null {
  const value = store.get(SESSION_COOKIE)?.value;
  return value && isWellFormedSessionId(value) ? hashSessionId(value) : null;
}

type RowLookup = { state: 'absent' } | { state: 'ended' } | { state: 'active'; row: SessionRow };

/**
 * The request's clock. Cookies alone do not end a prerender (a runtime prefetch resolves them),
 * so `connection()` defers the read to the request itself, as Cache Components requires.
 */
async function requestTime(): Promise<Date> {
  await connection();
  return new Date();
}

async function lookupRow(now?: Date): Promise<RowLookup> {
  const store = await cookies();
  if (!store.has(SESSION_COOKIE)) return { state: 'absent' };
  const hash = currentHash(store);
  const row = hash ? await findSessionByHash(hash) : null;
  if (!row) return { state: 'ended' };
  return row.expiresAt > (now ?? (await requestTime()))
    ? { state: 'active', row }
    : { state: 'ended' };
}

/** The deadline is capped at 30 days (SES-02); a session shorter than 1 s is refused before any write. */
export async function createSession(input: NewSession, now: Date = new Date()): Promise<void> {
  const capMs = now.getTime() + MAX_SESSION_SECONDS * 1000;
  const deadline = new Date(Math.min(input.expiresAt.getTime(), capMs));
  const maxAge = Math.floor((deadline.getTime() - now.getTime()) / 1000);
  if (maxAge < 1) throw new Error('Session deadline must be at least 1 second ahead');

  const store = await cookies();
  const id = newSessionId();
  await insertSession(
    {
      idHash: hashSessionId(id),
      userId: input.userId,
      accessToken: input.accessToken,
      refreshToken: input.refreshToken,
      accessTokenExpiresAt: input.accessTokenExpiresAt,
      expiresAt: deadline,
    },
    currentHash(store) ?? undefined,
  );
  setSessionCookie(store, id, maxAge + COOKIE_GRACE_SECONDS);
  clearBannerDismissed(store);
}

export async function getSession(now?: Date): Promise<SessionView | null> {
  const lookup = await lookupRow(now);
  return lookup.state === 'active'
    ? { userId: lookup.row.userId, expiresAt: lookup.row.expiresAt }
    : null;
}

function credentialsOf(row: SessionRow): SessionCredentials {
  return {
    accessToken: row.accessToken,
    refreshToken: row.refreshToken,
    accessTokenExpiresAt: row.accessTokenExpiresAt,
  };
}

export async function getSessionCredentials(now?: Date): Promise<SessionLookup> {
  const lookup = await lookupRow(now);
  return lookup.state === 'active'
    ? { state: 'active', credentials: credentialsOf(lookup.row) }
    : lookup;
}

/**
 * Renews the credentials once per stale session: the row lock makes a concurrent caller wait and
 * then read the renewed pair. `null` when the session has no valid row; a failure saves nothing.
 */
export async function renewSessionCredentials<F extends { ok: false }>(
  renew: (refreshToken: string) => Promise<{ ok: true; data: RenewedCredentials } | F>,
  now?: Date,
): Promise<{ ok: true; data: SessionCredentials } | F | null> {
  const hash = currentHash(await cookies());
  if (!hash) return null;

  const at = now ?? (await requestTime());
  return withLockedSession(hash, at, async (row, save) => {
    if (!row) return null;
    if (!needsRenewal(row.accessTokenExpiresAt, at)) {
      return { ok: true, data: credentialsOf(row) };
    }
    const renewed = await renew(row.refreshToken);
    if (!renewed.ok) return renewed;
    await save(renewed.data);
    return { ok: true, data: renewed.data };
  });
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const hash = currentHash(store);
  if (hash) await deleteSessionByHash(hash);
  clearBannerDismissed(store);
  clearSessionCookie(store);
}

/** Cookies cannot change while rendering, so a stale session goes through the clear route handler. */
export async function requireSession(locale: string): Promise<SessionView> {
  const session = await getSession();
  if (!session) redirect(`/api/session/clear?locale=${locale}`);
  return session;
}

/** Returns the refresh token to revoke; the cookie is cleared even when the storage throws. */
export async function signOutSession(): Promise<string | null> {
  const store = await cookies();
  try {
    const hash = currentHash(store);
    return hash ? await deleteLockedSession(hash) : null;
  } finally {
    clearBannerDismissed(store);
    clearSessionCookie(store);
  }
}

/** The state only, for routes that need no credential: no row and no token leave this file. */
export async function getSessionState(now?: Date): Promise<'absent' | 'ended' | 'active'> {
  return (await lookupRow(now)).state;
}
