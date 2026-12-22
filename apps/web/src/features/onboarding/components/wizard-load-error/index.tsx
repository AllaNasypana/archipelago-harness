'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useRetryLoad } from '@/hooks/use-retry-load';

type WizardLoadErrorProps = { text: { title: string; text: string; retry: string } };

/** A read of the step failed: the card says so and Try again reads the page again. */
export function WizardLoadError({ text }: WizardLoadErrorProps) {
  const { retry, isPending } = useRetryLoad();

  return (
    <StateBlock
      inline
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
