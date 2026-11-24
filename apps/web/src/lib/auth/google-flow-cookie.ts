import 'server-only';
import { GOOGLE_FLOW_COOKIE, GOOGLE_FLOW_SECONDS } from './constants';
import type { CookieStore } from './session-cookie';

/** Always `Secure` with no `Domain`: the `__Host-` prefix requires both. */
function flowCookieOptions(maxAge: number) {
  return { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge } as const;
}

export function setGoogleFlowCookie(store: CookieStore, id: string): void {
  store.set(GOOGLE_FLOW_COOKIE, id, flowCookieOptions(GOOGLE_FLOW_SECONDS));
}

/** Repeats every attribute: a `__Host-` cookie is only overwritten with `Secure` and `Path=/`. */
export function clearGoogleFlowCookie(store: CookieStore): void {
  store.set(GOOGLE_FLOW_COOKIE, '', flowCookieOptions(0));
}
