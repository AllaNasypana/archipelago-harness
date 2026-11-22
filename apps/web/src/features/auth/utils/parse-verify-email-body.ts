import { verifyEmailBodySchema } from '../schemas/verify-email-body-schema';

/** Rebuilds `{ token }` from the one known key, or `null` when the body is not an object with a string token. */
export function parseVerifyEmailBody(json: unknown): { token: string } | null {
  const result = verifyEmailBodySchema.safeParse(json);
  return result.success ? { token: result.data.token } : null;
}
