import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryButton } from '@/hooks/use-retry-button';
import type { UsePastWeeks } from '../../types';

export function WeeksLoadError({ onRetry, isPending }: UsePastWeeks['retry']) {
  const { messages } = useI18n();
  const { loadError } = messages.reflections.overview;
  const { buttonRef, retry } = useRetryButton({ onRetry, isPending });

  return (
    <StateBlock
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={loadError.title}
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
