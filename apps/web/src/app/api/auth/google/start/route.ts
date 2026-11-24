import { type NextRequest, NextResponse } from 'next/server';
import { googleFailurePath, googleStartQuerySchema, internalReturnPath } from '@/features/auth';
import { beginGoogleFlow } from '@/lib/auth/google-flow';

/**
 * Starts the Google flow: stores `state`, `nonce` and the PKCE verifier in a `bff` row behind an
 * HttpOnly cookie, then redirects to Google. It changes no session or account state.
 * The request is read before anything that uses the clock or randomness (Cache Components).
 */
export async function GET(request: NextRequest) {
  const query = googleStartQuerySchema.parse(Object.fromEntries(request.nextUrl.searchParams));
  // `internalReturnPath` folds `\` into `/`; the browser would read it the same way, so refuse it as `recoveryDestination` does.
  const returnTo = query.returnTo?.includes('\\')
    ? undefined
    : (internalReturnPath(query.returnTo ?? null) ?? undefined);

  const googleUrl = await beginGoogleFlow({
    origin: query.from,
    locale: query.locale,
    timeZone: query.timeZone,
    reason: query.reason,
    returnTo,
  });
  if (googleUrl !== null) return NextResponse.redirect(googleUrl, 302);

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
  return NextResponse.redirect(new URL(failure, request.url), 302);
}
