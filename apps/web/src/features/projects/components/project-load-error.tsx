'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { PageHeader } from '@/components/ui/page-header';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { StateBlock } from '@/components/ui/state-block';

export function ProjectLoadError() {
  const { locale, messages } = useI18n();
  const { details: text } = messages.projects;
  const { retry, isPending } = useRetryLoad();

  return (
    <>
      <PageHeader
        backHref={`/${locale}/projects`}
        backLabel={messages.appShell.nav.projects}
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
