'use client';

import { useEffect } from 'react';
import { useI18n } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { SIGNED_OUT_MESSAGE } from '../constants';
import { onSessionMessage } from '../utils/session-channel';
import { signedOutPath } from '../utils/signed-out-path';

export function useSignedOutListener(): void {
  const { locale } = useI18n();
  const { disarm } = useLeaveGuard();

  useEffect(
    () =>
      onSessionMessage(SIGNED_OUT_MESSAGE, () => {
        disarm();
        window.location.replace(signedOutPath(locale));
      }),
    [locale, disarm],
  );
}
