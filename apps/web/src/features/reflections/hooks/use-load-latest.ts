'use client';

import { useState, type RefObject } from 'react';
import { useI18n } from '@/features/i18n';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useRetryButton } from '@/hooks/use-retry-button';
import type { UseLoadLatest, UseYourReflection } from '../types';

/**
 * One press of Load the latest answers: busy while it reads, a toast when it fails. A focus on the
 * button goes to the section heading when the button goes.
 */
export function useLoadLatest({
  onLoad,
  headingRef,
}: {
  onLoad: UseYourReflection['loadLatest'];
  headingRef: RefObject<HTMLHeadingElement | null>;
}): UseLoadLatest {
  const { messages } = useI18n();
  const toast = useErrorToast();
  const [isLoading, setIsLoading] = useState(false);

  async function read() {
    toast.clear();
    setIsLoading(true);
    const result = await onLoad();
    setIsLoading(false);
    if (result === 'failed') {
      const title = messages.reflections.week.answers.conflict.loadFailed;
      toast.show({ tone: 'destructive', title });
    }
  }

  const { buttonRef, retry } = useRetryButton({
    onRetry: () => void read(),
    isPending: isLoading,
    focusTarget: headingRef,
  });

  return { buttonRef, isLoading, load: retry };
}
