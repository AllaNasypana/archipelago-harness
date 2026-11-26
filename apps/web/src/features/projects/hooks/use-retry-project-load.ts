'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';

export function useRetryProjectLoad(): { retry: () => void; isPending: boolean } {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const retry = () => startTransition(() => router.refresh());

  return { retry, isPending };
}
