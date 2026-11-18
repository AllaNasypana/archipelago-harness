'use client';

import { useEffect } from 'react';
import { useI18n } from '@/features/i18n';
import { SIGNED_OUT_CHANNEL, SIGNED_OUT_MESSAGE } from '../constants';
import { signedOutPath } from '../utils/signed-out-path';

export function useSignedOutListener(): void {
  const { locale } = useI18n();

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel(SIGNED_OUT_CHANNEL);
    channel.onmessage = (event: MessageEvent) => {
      if (event.data === SIGNED_OUT_MESSAGE) window.location.replace(signedOutPath(locale));
    };
    return () => channel.close();
  }, [locale]);
}
