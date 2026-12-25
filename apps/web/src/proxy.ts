import { type NextRequest, NextResponse } from 'next/server';
import { redirectBySession } from '@/features/auth/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { isLocale, LOCALE_COOKIE, localeFromCookie } from '@/features/i18n/server';

// The locale redirect runs first; session redirects then run on the localized path.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const locale = pathname.split('/')[1];
  if (isLocale(locale)) {
    // TEMPORARY: the home page has no content yet, so it leads to Login or the Dashboard.
    if (pathname === `/${locale}`) {
      const home = request.nextUrl.clone();
      home.pathname = `/${locale}/${request.cookies.has(SESSION_COOKIE) ? 'dashboard' : 'login'}`;
      home.search = '';
      return NextResponse.redirect(home, 307);
    }
    return redirectBySession(request, locale);
  }

  const url = request.nextUrl.clone();
  url.pathname = `/${localeFromCookie(request.cookies.get(LOCALE_COOKIE)?.value)}${pathname === '/' ? '' : pathname}`;
  return NextResponse.redirect(url, 307);
}

export const config = {
  // Page routes only: skip the BFF (`/api`), Next internals and any path with a file extension.
  matcher: ['/((?!api|_next|.*\\..*).*)'],
};
