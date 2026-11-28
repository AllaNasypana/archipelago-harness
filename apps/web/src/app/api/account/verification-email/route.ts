import { parseResendVerificationBody } from '@/features/auth/server';
import { clientIpFrom } from '@/lib/api/client-ip';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { requestVerificationEmail } from '@/lib/api/request-verification-email';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

/** The browser body is parsed down to `{ locale }`, never forwarded raw. */
export const POST = withSameOrigin(async (request) => {
  try {
    const { locale } = parseResendVerificationBody(await request.json().catch(() => undefined));
    const result = await requestVerificationEmail(locale, clientIpFrom(request.headers));
    return result.ok ? new Response(null, { status: 204 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
