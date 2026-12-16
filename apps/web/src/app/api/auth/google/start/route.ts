import { type NextRequest, NextResponse } from 'next/server';
import { googleFailurePath, googleStartQuerySchema } from '@/features/auth/server';
import { isLocale } from '@/features/i18n/server';
import { appUrl } from '@/lib/auth/app-origin';
import { beginGoogleFlow } from '@/lib/auth/google-flow';
import { internalReturnPath } from '@/lib/utils/internal-return-path';

/**
 * Starts the Google flow: stores `state`, `nonce` and the PKCE verifier in a `bff` row behind an
 * HttpOnly cookie, then redirects to Google. It changes no session or account state.
 * The request is read before anything that uses the clock or randomness (Cache Components).
 */
export async function GET(request: NextRequest) {
  const query = googleStartQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  const returnTo = internalReturnPath(query.returnTo ?? null, isLocale) ?? undefined;

  const googleUrl = await beginGoogleFlow({
    origin: query.from,
    locale: query.locale,
    timeZone: query.timeZone,
    reason: query.reason,
    returnTo,
  });
  if (googleUrl !== null) return redirectTo(googleUrl);

  const failure = googleFailurePath(
    {
      origin: query.from,
      locale: query.locale,
      reason: query.reason ?? null,
      returnTo: returnTo ?? null,
    },
    'failed',
    query.locale,
  );
  return redirectTo(appUrl(failure));
}

/** The redirect to Google carries `state` and `nonce`, so it is never cached or sent as a referrer. */
function redirectTo(url: string | URL): NextResponse {
  const response = NextResponse.redirect(url, 302);
  response.headers.set('Cache-Control', 'no-store');
  response.headers.set('Referrer-Policy', 'no-referrer');
  return response;
}
