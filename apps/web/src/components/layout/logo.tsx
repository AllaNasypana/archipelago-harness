'use client';

import { useI18n } from '@/features/i18n';
import { LogoMark } from './logo-mark';

export function Logo() {
  const { messages } = useI18n();

  return <LogoMark name={messages.common.appName} />;
}
