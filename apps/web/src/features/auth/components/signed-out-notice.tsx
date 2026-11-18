'use client';

import { CircleCheck } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import { useSignedOutNotice } from '../hooks/use-signed-out-notice';

export type SignedOutNoticeProps = {
  query: Promise<Record<string, string | string[] | undefined>>;
};

export function SignedOutNotice({ query }: SignedOutNoticeProps) {
  const { messages } = useI18n();
  if (!useSignedOutNotice(query)) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-md bg-success-soft p-3 text-sm text-foreground"
    >
      <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success" />
      {messages.auth.signIn.signedOut}
    </div>
  );
}
