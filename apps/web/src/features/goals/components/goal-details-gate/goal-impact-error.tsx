import { RefreshCw } from 'lucide-react';
import type { RefObject } from 'react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';

type GoalImpactErrorProps = {
  isRetrying: boolean;
  onRetry: () => void;
  retryRef: RefObject<HTMLButtonElement | null>;
};

/** The read failed: the error with Try again, which keeps the focus while it runs. */
export function GoalImpactError({ isRetrying, onRetry, retryRef }: GoalImpactErrorProps) {
  const { messages } = useI18n();

  return (
    <Banner
      tone="destructive"
      title={messages.goals.details.impact.error}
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
