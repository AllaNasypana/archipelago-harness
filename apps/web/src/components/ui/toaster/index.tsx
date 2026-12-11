'use client';

import { Toaster as Sonner } from 'sonner';
import { useI18n } from '@/features/i18n';
import { useToastPause } from './use-toast-pause';
import { ToastPauseContext } from '@/components/ui/toast-pause-context';

const OFFSET = { top: '4rem', right: '1rem' };

export function Toaster() {
  const { messages } = useI18n();
  const { isPaused, ref, handlers } = useToastPause();

  return (
    <ToastPauseContext value={isPaused}>
      <div ref={ref} {...handlers}>
        <Sonner
          position="top-right"
          offset={OFFSET}
          mobileOffset={OFFSET}
          theme="light"
          customAriaLabel={messages.toast.region}
        />
      </div>
    </ToastPauseContext>
  );
}
