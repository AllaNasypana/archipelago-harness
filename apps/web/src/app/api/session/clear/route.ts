import { type NextRequest, NextResponse } from 'next/server';
import { defaultLocale, isLocale } from '@/features/i18n/server';
import { getAccount } from '@/lib/api/get-account';
import { appUrl } from '@/lib/auth/app-origin';
import { endSession } from '@/lib/auth/session';
import { internalReturnPath } from '@/lib/utils/internal-return-path';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { sessionExpiredPath } from '@/lib/utils/session-expired-path';

/**
 * Ends the BFF session where NestJS or the row says it is over, and sends the user to Login
 * (no cookie) or Session Expired (with a reason and a safe return path). A session NestJS still
 * accepts, or an outage, goes back to the dashboard with nothing deleted (ADR-010).
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const requested = searchParams.get('locale');
  const locale = isLocale(requested) ? requested : defaultLocale;
  const redirectTo = (path: string) => NextResponse.redirect(appUrl(path), 307);

  const account = await getAccount();
  if (account.ok) return redirectTo(`/${locale}/dashboard`);

  const { code } = account.error;
  if (code === SESSION_MISSING_CODE) {
    await endSession();
    return redirectTo(`/${locale}/login`);
  }
  if (isSessionEndedCode(code)) {
    await endSession();
    return redirectTo(
      sessionExpiredPath(locale, code, internalReturnPath(searchParams.get('returnTo'), isLocale)),
    );
  }
  return redirectTo(`/${locale}/dashboard`);
}
