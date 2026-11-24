'use client';

import type { Ref } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n } from '@/features/i18n';

type RegistrationIncompleteProps = { messageRef: Ref<HTMLParagraphElement> };

/** The account exists but no session could be started (AC-5): the only way on is to sign in. */
export function RegistrationIncomplete({ messageRef }: RegistrationIncompleteProps) {
  const { locale, messages } = useI18n();
  const { register: texts } = messages.auth;

  return (
    <div className="flex flex-col gap-4">
      <p ref={messageRef} tabIndex={-1} className="text-sm outline-none">
        {texts.sessionNotEstablished}
      </p>
      <ButtonLink href={`/${locale}/login`} className="w-full">
        {texts.signIn}
      </ButtonLink>
    </div>
  );
}
