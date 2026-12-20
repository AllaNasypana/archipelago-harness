'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';

export function CreateGoalLoadError() {
  const { messages } = useI18n();
  const { loadError: text } = messages.goals.create;
  const { retry, isPending } = useRetryLoad();

  return (
    <StateBlock
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={text.title}
      text={text.text}
      action={
        <Button type="button" variant="outline" isLoading={isPending} onClick={retry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          {text.retry}
        </Button>
      }
    />
  );
}
