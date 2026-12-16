import { cookies } from 'next/headers';
import { type NextRequest, NextResponse } from 'next/server';
import { googleFailurePath, googleSuccessPath } from '@/features/auth/server';
import { defaultLocale, isLocale, LOCALE_COOKIE, localeFromCookie } from '@/features/i18n/server';
import { clientIpFrom } from '@/lib/api/client-ip';
import { signInWithGoogle } from '@/lib/api/sign-in-with-google';
import { appUrl } from '@/lib/auth/app-origin';
import { establishSession } from '@/lib/auth/establish-session';
import { takeGoogleFlow } from '@/lib/auth/google-flow';
import { isSameState } from '@/lib/auth/google-flow-secrets';

/**
 * Google returns here with a top-level cross-site GET, so `withSameOrigin` cannot apply: the
 * `state` check against the single-use flow row defends it. Every outcome is a bare redirect; the
 * handler logs nothing, so `code` and `state` never reach a log.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const flow = await takeGoogleFlow();
  const redirectTo = (path: string) => {
    const response = NextResponse.redirect(appUrl(path), 302);
    response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
  };
  const fail = async (kind: 'failed' | 'rate-limited') => {
    const cookieLocale = localeFromCookie((await cookies()).get(LOCALE_COOKIE)?.value);
    return redirectTo(googleFailurePath(flow, kind, cookieLocale));
  };

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  if (
    flow === null ||
    searchParams.has('error') ||
    !code ||
    state === null ||
    !isSameState(state, flow.state)
  ) {
    return fail('failed');
  }

  const result = await signInWithGoogle(
    {
      code,
      codeVerifier: flow.codeVerifier,
      nonce: flow.nonce,
      locale: isLocale(flow.locale) ? flow.locale : defaultLocale,
      timeZone: flow.timeZone ?? undefined,
    },
    clientIpFrom(request.headers),
  );
  if (!result.ok) return fail(result.status === 429 ? 'rate-limited' : 'failed');

  if (!(await establishSession(result.data.credentials))) return fail('failed');
  return redirectTo(googleSuccessPath(flow, result.data.isNewAccount));
}
