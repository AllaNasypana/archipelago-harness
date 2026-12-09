'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';

export function ContributionListError({
  retry,
}: {
  retry: { onRetry: () => void; isPending: boolean };
}) {
  const { messages } = useI18n();
  const { loadError } = messages.contributions.list;

  return (
    <StateBlock
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={loadError.title}
      text={loadError.text}
      action={
        <Button type="button" variant="outline" isLoading={retry.isPending} onClick={retry.onRetry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          {loadError.retry}
        </Button>
      }
    />
  );
}
