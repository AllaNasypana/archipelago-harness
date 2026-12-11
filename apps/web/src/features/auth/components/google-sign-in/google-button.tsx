'use client';

import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { GOOGLE_BUTTON_ID } from '../../constants';

export type GoogleButtonProps = { isRedirecting: boolean; onStart: () => void };

export function GoogleButton({ isRedirecting, onStart }: GoogleButtonProps) {
  const { messages } = useI18n();
  const { google } = messages.auth;

  return (
    <Button
      id={GOOGLE_BUTTON_ID}
      type="button"
      variant="outline"
      className="w-full"
      isLoading={isRedirecting}
      onClick={onStart}
    >
      {isRedirecting ? null : <Image src="/brand/google-g.svg" alt="" width={18} height={18} />}
      {isRedirecting ? google.redirecting : google.continue}
    </Button>
  );
}
