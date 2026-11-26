import { parseSignInBody } from '@/features/auth/server';
import { clientIpFrom } from '@/lib/api/client-ip';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { signIn } from '@/lib/api/sign-in';
import { establishSession } from '@/lib/auth/establish-session';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parseSignInBody(await request.json().catch(() => undefined));
  if (!body.ok) return Response.json(body.error, { status: 400 });

  const result = await signIn(body.data, clientIpFrom(request.headers));
  if (!result.ok) return bffErrorResponse(result);

  if (!(await establishSession(result.data))) return bffErrorResponse(unexpectedFailure);
  return new Response(null, { status: 204 });
});
