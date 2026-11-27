import { useTransition } from 'react';

export function usePageRetry(retry: () => void): { isPending: boolean; handleRetry: () => void } {
  const [isPending, startTransition] = useTransition();

  function handleRetry() {
    if (isPending) return;
    startTransition(() => retry());
  }

  return { isPending, handleRetry };
}
