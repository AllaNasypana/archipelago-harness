'use client';

import { CircleAlert, RefreshCw } from 'lucide-react';
import type { ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';
import { useDashboardRetry } from '../../hooks/use-dashboard-retry';

export function DashboardLoadError(): ReactElement {
  const { messages } = useI18n();
  const { loadError } = messages.dashboard;
  const { buttonRef, isPending, retry } = useDashboardRetry();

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
