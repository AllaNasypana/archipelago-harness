'use client';

import type { ReactNode } from 'react';
import { AuthFrame } from '@/components/layout/auth-frame';
import { LogoMark } from '@/components/layout/logo-mark';
import { LocaleToggle, useI18n } from '@/features/i18n';
import { SkipSetupLink } from './skip-setup-link';

export function WizardFrame({ children }: { children: ReactNode }) {
  const { messages } = useI18n();

  return (
    <AuthFrame
      isWide
      toggle={<LocaleToggle />}
      logo={<LogoMark name={messages.common.appName} isCompactBelowXs />}
      headerAction={<SkipSetupLink />}
    >
      {children}
    </AuthFrame>
  );
}
