'use client';

import { Toaster as Sonner } from 'sonner';
import { useI18n } from '@/features/i18n';

export function Toaster() {
  const { messages } = useI18n();

  return <Sonner position="top-center" theme="light" customAriaLabel={messages.toast.region} />;
}
