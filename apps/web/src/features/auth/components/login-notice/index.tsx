'use client';

import { CircleCheck } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import { useLoginNotice } from '../../hooks/use-login-notice';

export type LoginNoticeProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
};

export function LoginNotice({ query }: LoginNoticeProps) {
  const { messages } = useI18n();
  const kind = useLoginNotice(query);
  if (!kind) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-md bg-success-soft p-3 text-sm text-foreground"
    >
      <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
      {kind === 'password-updated'
        ? messages.auth.signIn.passwordUpdated
        : messages.auth.signIn.signedOut}
    </div>
  );
}
