'use client';

import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import { useRetryLoad } from '@/hooks/use-retry-load';
import { ReflectionLoadError } from '../reflection-load-error';

export function WeekLoadError(): ReactElement {
  const { messages } = useI18n();
  const { retry, isPending } = useRetryLoad();

  return (
    <ReflectionLoadError
      title={messages.reflections.week.loadErrorTitle}
      onRetry={retry}
      isPending={isPending}
    />
  );
}
