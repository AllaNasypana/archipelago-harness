import { parseSignInBody } from '@/features/auth';
import { clientIpFrom } from '@/lib/api/client-ip';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { signIn } from '@/lib/api/sign-in';
import { subjectOf } from '@/lib/auth/access-token';
import { createSession } from '@/lib/auth/session';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parseSignInBody(await request.json().catch(() => undefined));
  if (!body.ok) return Response.json(body.error, { status: 400 });

  const result = await signIn(body.data, clientIpFrom(request.headers));
  if (!result.ok) return bffErrorResponse(result);

  try {
    const { accessToken, accessTokenExpiresAt, refreshToken, sessionExpiresAt } = result.data;
    const userId = subjectOf(accessToken);
    const expiresAt = new Date(sessionExpiresAt);
    const accessExpiresAt = new Date(accessTokenExpiresAt);
    if (
      userId === null ||
      Number.isNaN(expiresAt.getTime()) ||
      Number.isNaN(accessExpiresAt.getTime())
    ) {
      return bffErrorResponse(unexpectedFailure);
    }
    await createSession({
      userId,
      accessToken,
      refreshToken,
      accessTokenExpiresAt: accessExpiresAt,
      expiresAt,
    });
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
  return new Response(null, { status: 204 });
});
