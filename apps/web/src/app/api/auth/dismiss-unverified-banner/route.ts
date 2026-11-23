import { cookies } from 'next/headers';
import {
  bffErrorResponse,
  sessionExpiredFailure,
  sessionMissingFailure,
  unexpectedFailure,
} from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { getSessionState } from '@/lib/auth/session';
import { setBannerDismissed } from '@/lib/auth/unverified-banner-cookie';

/** Records the dismissal for the browser session; the body is never read. */
export const POST = withSameOrigin(async () => {
  try {
    const state = await getSessionState();
    if (state === 'absent') return await sessionFailureResponse(sessionMissingFailure);
    if (state === 'ended') return await sessionFailureResponse(sessionExpiredFailure);
    setBannerDismissed(await cookies());
    return new Response(null, { status: 204 });
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
