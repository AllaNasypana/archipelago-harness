'use client';

import { RefreshCw } from 'lucide-react';
import type { RefObject } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';

type ImpactErrorProps = {
  isRetrying: boolean;
  onRetry: () => void;
  retryRef: RefObject<HTMLButtonElement | null>;
};

/** The error Banner of an impact read, with Try again, which keeps the focus while it runs. */
export function ImpactError({ isRetrying, onRetry, retryRef }: ImpactErrorProps) {
  const { messages } = useI18n();

  return (
    <Banner
      tone="destructive"
      title={messages.common.impact.error}
      action={
        <Button
          ref={retryRef}
          type="button"
          variant="outline"
          size="sm"
          keepFocus
          isLoading={isRetrying}
          onClick={onRetry}
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          {messages.common.loadMore.retry}
        </Button>
      }
    />
  );
}
