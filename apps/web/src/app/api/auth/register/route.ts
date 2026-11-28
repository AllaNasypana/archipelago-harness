import { parseRegisterBody } from '@/features/auth/server';
import { clientIpFrom } from '@/lib/api/client-ip';
import { bffErrorResponse } from '@/lib/api/errors';
import { register, sessionNotEstablished } from '@/lib/api/register';
import { establishSession } from '@/lib/auth/establish-session';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parseRegisterBody(await request.json().catch(() => undefined));
  if (!body.ok) return Response.json(body.error, { status: 400 });

  const result = await register(body.data, clientIpFrom(request.headers));
  if (!result.ok) return bffErrorResponse(result);

  if (!(await establishSession(result.data))) {
    return bffErrorResponse(sessionNotEstablished);
  }
  return new Response(null, { status: 204 });
});
