'use client';

import { LoaderCircle } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button-variants';
import { formatMessage, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { useResendVerification } from '../hooks/use-resend-verification';

type ResendVerificationProps = { email: string };

/** `aria-disabled`, not `disabled`: the button keeps focus while pending and while waiting. */
export function ResendVerification({ email }: ResendVerificationProps) {
  const { messages } = useI18n();
  const { resend } = messages.account;
  const { isPending, isWaiting, isSent, seconds, hintId, handleResend } = useResendVerification();

  return (
    <div className="mt-4 flex flex-col gap-2">
      <button
        type="button"
        onClick={handleResend}
        aria-disabled={isPending || isWaiting ? 'true' : undefined}
        aria-busy={isPending ? 'true' : undefined}
        aria-describedby={hintId}
        aria-label={isWaiting ? resend.label : undefined}
        className={cn(
          buttonVariants(),
          'w-full sm:w-auto aria-disabled:pointer-events-none aria-disabled:opacity-50',
        )}
      >
        {isPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
        {isWaiting ? formatMessage(resend.waiting, { seconds }) : resend.label}
        {isPending ? <span className="sr-only">{messages.common.loading}</span> : null}
      </button>
      <p id={hintId} className="text-sm text-muted-foreground">
        {resend.hint}
      </p>
      <p role="status" className="text-sm text-foreground">
        {isSent ? formatMessage(resend.sent, { email }) : null}
      </p>
    </div>
  );
}
