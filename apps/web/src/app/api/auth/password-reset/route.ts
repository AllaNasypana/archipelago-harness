import { parsePasswordResetBody } from '@/features/auth/server';
import { clientIpFrom } from '@/lib/api/client-ip';
import { bffErrorResponse } from '@/lib/api/errors';
import { requestPasswordReset } from '@/lib/api/request-password-reset';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parsePasswordResetBody(await request.json().catch(() => undefined));
  if (!body.ok) return Response.json(body.error, { status: 400 });

  const result = await requestPasswordReset(body.data, clientIpFrom(request.headers));
  return result.ok ? new Response(null, { status: 204 }) : bffErrorResponse(result);
});
