'use client';

import { RotateCw } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useRetryButton } from '@/hooks/use-retry-button';

type RetrySaveProps = {
  isRetrying: boolean;
  onRetry: () => void;
  /** Takes the focus when Retry goes while it holds it. */
  headingRef: RefObject<HTMLHeadingElement | null>;
};

export function RetrySave({ isRetrying, onRetry, headingRef }: RetrySaveProps): ReactElement {
  const { messages } = useI18n();
  const { buttonRef, retry } = useRetryButton({
    onRetry,
    isPending: isRetrying,
    focusTarget: headingRef,
  });

  return (
    <Button
      ref={buttonRef}
      type="button"
      variant="outline"
      size="sm"
      keepFocus
      isLoading={isRetrying}
      onClick={retry}
    >
      <RotateCw aria-hidden="true" className="size-4" />
      {messages.reflections.week.answers.retry}
    </Button>
  );
}
