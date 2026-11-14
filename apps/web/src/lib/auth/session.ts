import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  deleteSessionByHash,
  findSessionByHash,
  insertSession,
  updateSessionCredentials,
} from '@/lib/db/session-repository';
import { MAX_SESSION_SECONDS, SESSION_COOKIE } from './constants';
import { clearSessionCookie, setSessionCookie } from './session-cookie';
import { hashSessionId, isWellFormedSessionId, newSessionId } from './session-id';
import type { NewSession, SessionCredentials, SessionView } from './types';

type CookieJar = Awaited<ReturnType<typeof cookies>>;

/** The hash of the cookie's identifier, or `null` when absent or malformed (no database call). */
function currentHash(store: CookieJar): string | null {
  const value = store.get(SESSION_COOKIE)?.value;
  return value && isWellFormedSessionId(value) ? hashSessionId(value) : null;
}

/** The clock is read after the request-time reads: `new Date()` first would break Cache Components prerendering. */
async function findValidRow(now?: Date) {
  const hash = currentHash(await cookies());
  if (!hash) return null;
  const row = await findSessionByHash(hash);
  return row && row.expiresAt > (now ?? new Date()) ? row : null;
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
      expiresAt: deadline,
    },
    currentHash(store) ?? undefined,
  );
  setSessionCookie(store, id, maxAge);
}

export async function getSession(now?: Date): Promise<SessionView | null> {
  const row = await findValidRow(now);
  return row && { userId: row.userId, expiresAt: row.expiresAt };
}

export async function getSessionCredentials(now?: Date): Promise<SessionCredentials | null> {
  const row = await findValidRow(now);
  return row && { accessToken: row.accessToken, refreshToken: row.refreshToken };
}

export async function replaceSessionCredentials(
  credentials: SessionCredentials,
  now: Date = new Date(),
): Promise<boolean> {
  const hash = currentHash(await cookies());
  return hash ? updateSessionCredentials(hash, credentials, now) : false;
}

export async function endSession(): Promise<void> {
  const store = await cookies();
  const hash = currentHash(store);
  if (hash) await deleteSessionByHash(hash);
  clearSessionCookie(store);
}

/** Cookies cannot change while rendering, so a stale session goes through the clear route handler. */
export async function requireSession(locale: string): Promise<SessionView> {
  const session = await getSession();
  if (!session) redirect(`/api/session/clear?locale=${locale}`);
  return session;
}
