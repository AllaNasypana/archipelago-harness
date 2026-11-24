import type { ErrorToastContent } from '@/components/ui/error-toast';
import type { Messages } from '@/features/i18n';
import type { SignInFailure } from '../types';

/** The toast for a failure; `null` when only field errors are shown. */
export function toastOf(failure: SignInFailure, messages: Messages): ErrorToastContent | null {
  const { signIn } = messages.auth;
  switch (failure.kind) {
    case 'invalid_credentials':
    case 'unexpected':
      return { tone: 'destructive', title: messages.errors[failure.kind] };
    case 'rate_limited':
      return failure.seconds === null
        ? {
            tone: 'warning',
            title: signIn.rateLimitedTitle,
            description: signIn.rateLimitedWaitUnknown,
          }
        : { tone: 'warning', title: signIn.rateLimitedTitle };
    case 'validation_failed':
      return null;
  }
}
