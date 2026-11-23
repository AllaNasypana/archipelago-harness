import 'server-only';
import { UNVERIFIED_BANNER_COOKIE } from './constants';

interface BannerCookieStore {
  get(name: string): { value: string } | undefined;
  has(name: string): boolean;
  set(name: string, value: string, options?: Record<string, unknown>): unknown;
}

/** No `maxAge`: a browser-session cookie, so the dismissal lasts until the browser is closed. */
function bannerCookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    ...(maxAge === undefined ? {} : { maxAge }),
  } as const;
}

export function setBannerDismissed(store: BannerCookieStore): void {
  store.set(UNVERIFIED_BANNER_COOKIE, '1', bannerCookieOptions());
}

/** Writes only when the request carries the cookie, so other responses gain no `Set-Cookie`. */
export function clearBannerDismissed(store: BannerCookieStore): void {
  if (store.has(UNVERIFIED_BANNER_COOKIE)) {
    store.set(UNVERIFIED_BANNER_COOKIE, '', bannerCookieOptions(0));
  }
}

export function isBannerDismissed(store: BannerCookieStore): boolean {
  return store.get(UNVERIFIED_BANNER_COOKIE)?.value === '1';
}
