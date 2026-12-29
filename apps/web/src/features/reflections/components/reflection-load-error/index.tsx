'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryButton } from '@/hooks/use-retry-button';
import type { UsePastWeeks } from '../../types';

type ReflectionLoadErrorProps = UsePastWeeks['retry'] & {
  title: string;
  /** Inside a section card. */
  inline?: boolean;
};

/** The load error of a Reflection view, with Try again. */
export function ReflectionLoadError({
  title,
  onRetry,
  isPending,
  inline,
}: ReflectionLoadErrorProps) {
  const { messages } = useI18n();
  const { loadError } = messages.reflections.overview;
  const { buttonRef, retry } = useRetryButton({ onRetry, isPending });

  return (
    <StateBlock
      inline={inline}
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={title}
      text={loadError.text}
      action={
        <Button
          ref={buttonRef}
          type="button"
          variant="outline"
          keepFocus
          isLoading={isPending}
          onClick={retry}
        >
          <RefreshCw aria-hidden="true" className="size-4" />
          {loadError.retry}
        </Button>
      }
    />
  );
}
