import type { ErrorToastContent } from '@/components/ui/error-toast';
import type { Messages } from '@/features/i18n';
import type { ResendOutcome } from '../types';
import { parseRetryAfter } from './parse-retry-after';

/** Maps a BFF answer by its `code`, never by status: a `401` here is not "session ended" (ADR-008). */
export function toResendOutcome(body: unknown, retryAfter: string | null): ResendOutcome {
  if (typeof body !== 'object' || body === null) return { kind: 'unexpected' };
  switch ((body as Record<string, unknown>).code) {
    case 'email_already_verified':
      return { kind: 'already_verified' };
    case 'rate_limited':
      return { kind: 'rate_limited', seconds: parseRetryAfter(retryAfter) };
    default:
      return { kind: 'unexpected' };
  }
}

/** The toast for an outcome; `null` when the UI shows none. */
export function toResendToast(
  outcome: ResendOutcome,
  messages: Messages,
): ErrorToastContent | null {
  const { resend } = messages.account;
  switch (outcome.kind) {
    case 'rate_limited':
      return outcome.seconds === null
        ? {
            tone: 'warning',
            title: resend.rateLimitedTitle,
            description: resend.rateLimitedWaitUnknown,
          }
        : { tone: 'warning', title: resend.rateLimitedTitle };
    case 'already_verified':
      return { tone: 'info', title: resend.alreadyVerified };
    case 'unexpected':
      return { tone: 'destructive', title: messages.errors.unexpected };
    case 'sent':
    case 'session_ended':
      return null;
  }
}
