import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { signOut } from '@/lib/api/sign-out';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { signOutSession } from '@/lib/auth/session';

/** NestJS is called only after the session row is deleted and committed. */
export const POST = withSameOrigin(async () => {
  let refreshToken: string | null;
  try {
    refreshToken = await signOutSession();
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
  if (refreshToken !== null) await signOut(refreshToken);
  return new Response(null, { status: 204 });
});
