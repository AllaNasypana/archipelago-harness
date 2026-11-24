'use client';

import { useEffect } from 'react';
import { useI18n } from '@/features/i18n';
import { SIGNED_OUT_MESSAGE } from '../constants';
import { onSessionMessage } from '../utils/session-channel';
import { signedOutPath } from '../utils/signed-out-path';

export function useSignedOutListener(): void {
  const { locale } = useI18n();

  useEffect(
    () =>
      onSessionMessage(SIGNED_OUT_MESSAGE, () => window.location.replace(signedOutPath(locale))),
    [locale],
  );
}
