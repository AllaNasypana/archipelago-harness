import { type NextRequest, NextResponse } from 'next/server';
import { defaultLocale, isLocale } from '@/features/i18n';
import { endSession, getSession } from '@/lib/auth/session';

/** Clears a stale session cookie, then sends the user to login (or back to the dashboard if valid). */
export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get('locale');
  const locale = isLocale(requested) ? requested : defaultLocale;

  if (await getSession()) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url), 307);
  }
  await endSession();
  return NextResponse.redirect(new URL(`/${locale}/login`, request.url), 307);
}
