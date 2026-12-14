'use client';

import { useRouter } from 'next/navigation';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';

export function useRetryLoad(): { retry: () => void; isPending: boolean } {
  const router = useRouter();
  const [isPending, startTransition] = useRefreshTransition();

  const retry = () => startTransition(() => router.refresh());

  return { retry, isPending };
}
