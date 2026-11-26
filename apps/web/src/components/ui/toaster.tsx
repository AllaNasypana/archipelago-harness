'use client';

import { Toaster as Sonner } from 'sonner';
import { useI18n } from '@/features/i18n';

const OFFSET = { top: '4rem', right: '1rem' };

export function Toaster() {
  const { messages } = useI18n();

  return (
    <Sonner
      position="top-right"
      offset={OFFSET}
      mobileOffset={OFFSET}
      theme="light"
      customAriaLabel={messages.toast.region}
    />
  );
}
