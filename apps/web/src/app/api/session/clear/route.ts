import { type NextRequest, NextResponse } from 'next/server';
import { defaultLocale, isLocale } from '@/features/i18n';
import { getAccount } from '@/lib/api/get-account';
import { endSession, getSession } from '@/lib/auth/session';

/**
 * Ends the BFF session and sends the user to login, unless the session is still valid: a row
 * within its lifetime whose credential NestJS does not refuse goes back to the dashboard (ADR-010).
 */
export async function GET(request: NextRequest) {
  const requested = request.nextUrl.searchParams.get('locale');
  const locale = isLocale(requested) ? requested : defaultLocale;

  const account = (await getSession()) ? await getAccount() : null;
  if (account && (account.ok || account.error.code !== 'session_invalid')) {
    return NextResponse.redirect(new URL(`/${locale}/dashboard`, request.url), 307);
  }
  await endSession();
  return NextResponse.redirect(new URL(`/${locale}/login`, request.url), 307);
}
