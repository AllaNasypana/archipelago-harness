import type { ErrorToastContent } from '@/components/ui/error-toast';
import type { Messages } from '@/features/i18n';
import type { RegisterFailure } from '../types';

/** The toast for a failure; `null` when the form shows it another way. */
export function registerToastOf(
  failure: RegisterFailure,
  messages: Messages,
): ErrorToastContent | null {
  const { register } = messages.auth;
  switch (failure.kind) {
    case 'unexpected':
      return { tone: 'destructive', title: messages.errors.unexpected };
    case 'rate_limited':
      return failure.seconds === null
        ? {
            tone: 'warning',
            title: register.rateLimitedTitle,
            description: register.rateLimitedWaitUnknown,
          }
        : { tone: 'warning', title: register.rateLimitedTitle };
    case 'field_errors':
    case 'session_not_established':
      return null;
  }
}
