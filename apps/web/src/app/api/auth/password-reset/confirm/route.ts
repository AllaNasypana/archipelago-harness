import { parseConfirmPasswordResetBody } from '@/features/auth/server';
import { confirmPasswordReset, invalidResetLink } from '@/lib/api/confirm-password-reset';
import { bffErrorResponse } from '@/lib/api/errors';
import { signOut } from '@/lib/api/sign-out';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { signOutSession } from '@/lib/auth/session';

/**
 * On `204` the local session ends the way Logout does: the row is deleted first, then its refresh
 * token is revoked best-effort. Unlike Logout the answer stays `204` even after a storage error:
 * the password is already reset, so the browser must go on to Login (AC-2, AC-7).
 */
export const POST = withSameOrigin(async (request) => {
  const body = parseConfirmPasswordResetBody(await request.json().catch(() => undefined));
  if (!body.ok) {
    return body.kind === 'link_invalid'
      ? bffErrorResponse(invalidResetLink)
      : Response.json(body.error, { status: 400 });
  }

  const result = await confirmPasswordReset(body.data);
  if (!result.ok) return bffErrorResponse(result);

  let refreshToken: string | null;
  try {
    refreshToken = await signOutSession();
  } catch {
    refreshToken = null;
  }
  if (refreshToken !== null) await signOut(refreshToken);
  return new Response(null, { status: 204 });
});
