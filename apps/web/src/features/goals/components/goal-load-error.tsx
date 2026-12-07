'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageHeader } from '@/components/ui/page-header';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';

export function GoalLoadError() {
  const { locale, messages } = useI18n();
  const text = messages.goals.details;
  const { retry, isPending } = useRetryLoad();

  return (
    <>
      <PageHeader
        backHref={`/${locale}/goals`}
        backLabel={messages.appShell.nav.goals}
        title={text.heading}
      />
      <StateBlock
        icon={CircleAlert}
        tone="bg-muted text-destructive"
        title={text.loadError.title}
        text={text.loadError.text}
        action={
          <Button type="button" variant="outline" isLoading={isPending} onClick={retry}>
            <RefreshCw aria-hidden="true" className="size-4" />
            {text.loadError.retry}
          </Button>
        }
      />
    </>
  );
}
