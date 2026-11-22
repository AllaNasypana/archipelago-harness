import { parseVerifyEmailBody } from '@/features/auth';
import { bffErrorResponse } from '@/lib/api/errors';
import { invalidLink, verifyEmail } from '@/lib/api/verify-email';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parseVerifyEmailBody(await request.json().catch(() => undefined));
  if (!body) return bffErrorResponse(invalidLink);

  const result = await verifyEmail(body.token);
  return result.ok ? new Response(null, { status: 204 }) : bffErrorResponse(result);
});
