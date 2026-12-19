'use client';

import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';

/**
 * Reads never retry on their own and never refetch on window focus (D-03-42). Mutations are never
 * paused offline: they run at once and fail, and nothing is sent later (D-06-26).
 */
export const QUERY_DEFAULTS: DefaultOptions = {
  queries: { retry: false, refetchOnWindowFocus: false },
  mutations: { networkMode: 'always' },
};

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: QUERY_DEFAULTS }));

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
