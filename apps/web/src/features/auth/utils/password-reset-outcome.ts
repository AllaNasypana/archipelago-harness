import type { ErrorToastContent } from '@/components/ui/error-toast';
import type { Messages } from '@/features/i18n';
import type { PasswordResetFailure } from '../types';
import { parseRetryAfter } from './parse-retry-after';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCodes(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((code) => typeof code === 'string');
}

/** Maps a BFF answer by its `code`, never by status (ADR-008). */
export function toPasswordResetFailure(
  body: unknown,
  retryAfter: string | null,
): PasswordResetFailure {
  if (!isRecord(body)) return { kind: 'unexpected' };
  switch (body.code) {
    case 'rate_limited':
      return { kind: 'rate_limited', seconds: parseRetryAfter(retryAfter) };
    case 'validation_failed': {
      const email = isRecord(body.fieldErrors) ? body.fieldErrors.email : undefined;
      return isCodes(email)
        ? { kind: 'validation_failed', fieldErrors: { email } }
        : { kind: 'unexpected' };
    }
    default:
      return { kind: 'unexpected' };
  }
}

/** The toast for a failure; `null` when only a field error is shown. */
export function toPasswordResetToast(
  failure: PasswordResetFailure,
  messages: Messages,
): ErrorToastContent | null {
  const { forgotPassword } = messages.auth;
  switch (failure.kind) {
    case 'unexpected':
      return { tone: 'destructive', title: messages.errors.unexpected };
    case 'rate_limited':
      return failure.seconds === null
        ? {
            tone: 'warning',
            title: forgotPassword.rateLimitedTitle,
            description: forgotPassword.rateLimitedWaitUnknown,
          }
        : { tone: 'warning', title: forgotPassword.rateLimitedTitle };
    case 'validation_failed':
      return null;
  }
}
