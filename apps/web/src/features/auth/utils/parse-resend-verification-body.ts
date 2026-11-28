import type { Locale } from '@/features/i18n/server';
import { resendVerificationBodySchema } from '../schemas/resend-verification-body-schema';

/** Rebuilds `{ locale }` from the one known key, so no other browser field survives. */
export function parseResendVerificationBody(json: unknown): { locale: Locale } {
  return { locale: resendVerificationBodySchema.parse(json).locale };
}
