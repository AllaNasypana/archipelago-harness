import { type NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';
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
  if (!target) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${locale}/${target}`;
  url.search = '';
  return NextResponse.redirect(url, 307);
}
