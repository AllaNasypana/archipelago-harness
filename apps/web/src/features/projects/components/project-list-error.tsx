'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useRetryProjectLoad } from '../hooks/use-retry-project-load';
import { StateBlock } from '@/components/ui/state-block';

export function ProjectListError() {
  const { messages } = useI18n();
  const { loadError } = messages.projects.list;
  const { retry, isPending } = useRetryProjectLoad();

  return (
    <StateBlock
      icon={CircleAlert}
      tone="bg-muted text-destructive"
      title={loadError.title}
      text={loadError.text}
      action={
        <Button type="button" variant="outline" isLoading={isPending} onClick={retry}>
          <RefreshCw aria-hidden="true" className="size-4" />
          {messages.projects.details.loadError.retry}
        </Button>
      }
    />
  );
}
