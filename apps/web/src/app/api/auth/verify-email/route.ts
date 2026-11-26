import { revalidatePath } from 'next/cache';
import { parseVerifyEmailBody } from '@/features/auth/server';
import { bffErrorResponse } from '@/lib/api/errors';
import { invalidLink, verifyEmail } from '@/lib/api/verify-email';
import { withSameOrigin } from '@/lib/auth/same-origin';

export const POST = withSameOrigin(async (request) => {
  const body = parseVerifyEmailBody(await request.json().catch(() => undefined));
  if (!body) return bffErrorResponse(invalidLink);

  const result = await verifyEmail(body.token);
  if (!result.ok) return bffErrorResponse(result);

  // The Dashboard shows the unverified banner; its next visit must read the account again.
  revalidatePath('/[locale]/(protected)/dashboard', 'page');
  return new Response(null, { status: 204 });
});
