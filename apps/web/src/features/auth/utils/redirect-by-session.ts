import { type NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { RETURN_TO_HEADER } from '../constants';
import { isAuthPath, isPublicPath } from './session-paths';

// Session redirects work on the locale-stripped path and keep the prefix (D-01-10).
// Cookie presence is an optimistic check only.
export function redirectBySession(request: NextRequest, locale: string) {
  const path = request.nextUrl.pathname.slice(locale.length + 1) || '/';
  const hasSession = request.cookies.has(SESSION_COOKIE);

  const target =
    !isPublicPath(path) && !hasSession
      ? 'login'
      : isAuthPath(path) && hasSession
        ? 'dashboard'
        : null;
  if (!target) {
    // Set on the forwarded request only, so a browser-sent value is overwritten and never echoed.
    const headers = new Headers(request.headers);
    headers.set(RETURN_TO_HEADER, request.nextUrl.pathname + request.nextUrl.search);
    return NextResponse.next({ request: { headers } });
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/${target}`;
  url.search = '';
  return NextResponse.redirect(url, 307);
}
