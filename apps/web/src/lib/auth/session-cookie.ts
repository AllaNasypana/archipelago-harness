import 'server-only';
import { SESSION_COOKIE } from '@/features/auth';

export interface CookieStore {
  set(name: string, value: string, options?: Record<string, unknown>): unknown;
}

/** Always `Secure` with no `Domain`: the `__Host-` prefix requires both. */
export function sessionCookieOptions(maxAge: number) {
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge } as const;
}

export function setSessionCookie(store: CookieStore, id: string, maxAge: number): void {
  store.set(SESSION_COOKIE, id, sessionCookieOptions(maxAge));
}

/** Repeats every attribute: a `__Host-` cookie is only overwritten with `Secure` and `Path=/`. */
export function clearSessionCookie(store: CookieStore): void {
  store.set(SESSION_COOKIE, '', sessionCookieOptions(0));
}
