import type { InfiniteData, UseInfiniteQueryOptions } from '@tanstack/react-query';
import type { RefObject } from 'react';
import type { LoadMoreState } from './load-more';

export type PagedListPage<T> = { items: T[]; nextCursor: string | null; totalCount?: number };

/** `TExtra`: what a list's page carries besides its rows. */
export type UsePagedListOptions<
  T,
  TQueryKey extends readonly unknown[] = readonly unknown[],
  TExtra extends object = object,
> = {
  queryOptions: UseInfiniteQueryOptions<
    PagedListPage<T> & TExtra,
    Error,
    InfiniteData<PagedListPage<T> & TExtra, unknown>,
    TQueryKey,
    string | null
  >;
  focusKey: string;
  isSessionEnded: (error: unknown) => boolean;
};

export type PagedList<T> = {
  view: 'loading' | 'error' | 'rows' | 'none';
  items: T[];
  isDimmed: boolean;
  loadMore: { state: LoadMoreState; onActivate: () => void } | null;
  retry: { onRetry: () => void; isPending: boolean };
  /** The last loaded page's total, `null` when the list has none or shows no rows. */
  totalCount: number | null;
  rootRef: RefObject<HTMLDivElement | null>;
};
