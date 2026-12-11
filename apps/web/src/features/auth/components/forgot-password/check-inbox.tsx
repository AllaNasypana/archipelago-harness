'use client';

import { Button } from '@/components/ui/button';
import { formatMessage, useI18n } from '@/features/i18n';
import { useCheckInbox } from '../../hooks/use-check-inbox';

type CheckInboxProps = { email: string; onChangeEmail: () => void };

export function CheckInbox({ email, onChangeEmail }: CheckInboxProps) {
  const { messages } = useI18n();
  const { inbox } = messages.auth.forgotPassword;
  const { isPending, isWaiting, seconds, handleResend } = useCheckInbox(email);

  return (
    <div className="flex flex-col items-center gap-4">
      <Button
        type="button"
        variant="outline"
        keepFocus
        className="w-full"
        isLoading={isPending}
        disabled={isWaiting}
        aria-label={isWaiting ? inbox.resend : undefined}
        onClick={handleResend}
      >
        {isWaiting ? formatMessage(inbox.resendWaiting, { seconds }) : inbox.resend}
      </Button>
      <button type="button" className="link text-sm" onClick={onChangeEmail}>
        {inbox.differentEmail}
      </button>
    </div>
  );
}
