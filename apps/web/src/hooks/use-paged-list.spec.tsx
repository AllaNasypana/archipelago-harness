import {
  QueryClient,
  QueryClientProvider,
  infiniteQueryOptions,
  useMutation,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { dropAllMarks } from '@/lib/utils/page-reread-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import type { PagedListPage } from '@/types/paged-list';
import { usePagedList } from './use-paged-list';

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const focusSpy = vi.hoisted(() => vi.fn());
vi.mock('@/hooks/use-load-more-focus', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/hooks/use-load-more-focus')>();
  return {
    ...actual,
    useLoadMoreFocus: (args: Parameters<typeof actual.useLoadMoreFocus>[0]) => {
      focusSpy(args);
      return actual.useLoadMoreFocus(args);
    },
  };
});

class EndedError extends Error {}

type Row = { id: number };
const rows = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, i) => ({ id: from + i }));

const read = vi.fn<(cursor: string | null) => Promise<PagedListPage<Row>>>();
let client: QueryClient;

function optionsFor(key: string, isSessionEnded: (e: unknown) => boolean = () => false) {
  return {
    queryOptions: infiniteQueryOptions({
      queryKey: ['paged-list-test', key] as const,
      initialPageParam: null as string | null,
      getNextPageParam: ({ nextCursor }: PagedListPage<Row>) => nextCursor,
      queryFn: ({ pageParam }): Promise<PagedListPage<Row>> => read(pageParam),
    }),
    focusKey: key,
    isSessionEnded,
  };
}

function setup(props: { key?: string; isSessionEnded?: (e: unknown) => boolean } = {}) {
  return renderHook((p: { key: string }) => usePagedList(optionsFor(p.key, props.isSessionEnded)), {
    initialProps: { key: props.key ?? 'a' },
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

const deferred = <V,>() => {
  let resolve!: (value: V) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<V>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  read.mockReset();
  focusSpy.mockReset();
});

describe('usePagedList session end (AC-3)', () => {
  it('is loading with no row when the predicate says the first page ended the session (AC-3)', async () => {
    read.mockRejectedValue(new EndedError());
    const { result } = setup({ isSessionEnded: (e) => e instanceof EndedError });

    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    await act(async () => {});
    expect(result.current.view).toBe('loading');
    expect(result.current.items).toEqual([]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps the rows with a pending Load More when the predicate says a next page ended the session (AC-3)', async () => {
    read.mockImplementation(async (cursor) => {
      if (cursor === 'C1') throw new EndedError();
      return { items: rows(1, 2), nextCursor: 'C1' };
    });
    const { result } = setup({ isSessionEnded: (e) => e instanceof EndedError });
    await waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));

    await act(async () => result.current.loadMore?.onActivate());

    await waitFor(() => expect(result.current.loadMore?.state).toBe('pending'));
    expect(result.current.view).toBe('rows');
    expect(result.current.items).toEqual(rows(1, 2));
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('is error for the same first-page error when the predicate says it is not an ended session (AC-3)', async () => {
    read.mockRejectedValue(new EndedError());
    const { result } = setup({ isSessionEnded: () => false });

    await waitFor(() => expect(result.current.view).toBe('error'));
    expect(result.current.items).toEqual([]);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('keeps the rows with a failed Load More for the same next-page error when the predicate is false (AC-3)', async () => {
    read.mockImplementation(async (cursor) => {
      if (cursor === 'C1') throw new EndedError();
      return { items: rows(1, 2), nextCursor: 'C1' };
    });
    const { result } = setup({ isSessionEnded: () => false });
    await waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));

    await act(async () => result.current.loadMore?.onActivate());

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
    expect(result.current.items).toEqual(rows(1, 2));
  });
});

describe('usePagedList focus (AC-4)', () => {
  it('passes its focusKey and the rows shown to useLoadMoreFocus (AC-4)', async () => {
    read.mockResolvedValue({ items: rows(1, 3), nextCursor: null });
    const { result } = setup({ key: 'k1' });

    await waitFor(() => expect(result.current.view).toBe('rows'));

    expect(focusSpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ key: 'k1', hasMore: false, count: 3 }),
    );
  });
});

describe('usePagedList result shape (AC-5)', () => {
  it('returns no item and no Load More while loading (AC-5)', () => {
    read.mockReturnValue(new Promise(() => {}));
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    expect(result.current.items).toEqual([]);
    expect(result.current.loadMore).toBeNull();
    expect(result.current.isDimmed).toBe(false);
  });

  it('is none with no item and no Load More for an empty first page (AC-5)', async () => {
    read.mockResolvedValue({ items: [], nextCursor: null });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.items).toEqual([]);
    expect(result.current.loadMore).toBeNull();
  });

  it('offers Load More only on rows with a next cursor (AC-5)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: 'C1' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.items).toEqual(rows(1, 2));
    expect(result.current.loadMore).not.toBeNull();
  });

  it('is loading, not none, and dimmed over an empty placeholder first page (AC-5, D-04-19)', async () => {
    const next = deferred<PagedListPage<Row>>();
    read.mockResolvedValueOnce({ items: [], nextCursor: null });
    const { result, rerender } = setup({ key: 'a' });
    await waitFor(() => expect(result.current.view).toBe('none'));
    read.mockReturnValueOnce(next.promise);

    rerender({ key: 'b' });

    await waitFor(() => expect(result.current.isDimmed).toBe(true));
    expect(result.current.view).toBe('loading');
    expect(result.current.items).toEqual([]);
    await act(async () => next.resolve({ items: rows(1, 1), nextCursor: null }));
    await waitFor(() => expect(result.current.view).toBe('rows'));
  });

  it('marks retry pending while Try again refetches (AC-5)', async () => {
    read.mockRejectedValueOnce(new Error('boom'));
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    const again = deferred<PagedListPage<Row>>();
    read.mockReturnValueOnce(again.promise);

    act(() => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.retry.isPending).toBe(true));
    await act(async () => again.resolve({ items: rows(1, 1), nextCursor: null }));
    await waitFor(() => expect(result.current.retry.isPending).toBe(false));
    expect(result.current.view).toBe('rows');
  });
});

describe('usePagedList totalCount (US-05-04-web AC-2, C2)', () => {
  it('is the total of the last loaded page, and follows the next page after Load More (AC-2)', async () => {
    read.mockImplementation(async (cursor) =>
      cursor === 'C1'
        ? { items: rows(3, 4), nextCursor: null, totalCount: 5 }
        : { items: rows(1, 2), nextCursor: 'C1', totalCount: 4 },
    );
    const { result } = setup();
    await waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));
    expect(result.current.totalCount).toBe(4);

    await act(async () => result.current.loadMore?.onActivate());

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(result.current.items).toEqual(rows(1, 4));
    expect(result.current.totalCount).toBe(5);
  });

  it('is null for a list whose pages carry no total (AC-2)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: null });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.totalCount).toBeNull();
  });

  it('is null while loading, on none and on error, even when a total was read (AC-2)', async () => {
    read.mockReturnValue(new Promise(() => {}));
    const loading = setup();
    expect(loading.result.current.totalCount).toBeNull();

    read.mockReset().mockResolvedValue({ items: [], nextCursor: null, totalCount: 0 });
    const none = setup({ key: 'none' });
    await waitFor(() => expect(none.result.current.view).toBe('none'));
    expect(none.result.current.totalCount).toBeNull();

    read.mockReset().mockRejectedValue(new Error('boom'));
    const failed = setup({ key: 'error' });
    await waitFor(() => expect(failed.result.current.view).toBe('error'));
    expect(failed.result.current.totalCount).toBeNull();
  });
});

describe('usePagedList background re-read (US-05-15-web AC-4, AC-5)', () => {
  const KEY = ['paged-list-test', 'bg'] as const;
  const Guard = guardWrapper(fakeLeaveGuard());
  /** While set, the tab's mutation stays pending until it settles. */
  let mutationGate: Promise<void> | null = null;

  /** The list with the layout's listener mounted beside it, and a mutation of the tab. */
  function setupReread(isSessionEnded: (e: unknown) => boolean = () => false) {
    return renderHook(
      () => {
        const list = usePagedList(optionsFor('bg', isSessionEnded));
        const mutation = useMutation({
          mutationFn: async () => {
            await mutationGate;
          },
          onSuccess: () => client.invalidateQueries({ queryKey: KEY }),
        });
        return { list, mutation };
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>
            <Guard>
              <PageRereadListener />
              {children}
            </Guard>
          </QueryClientProvider>
        ),
      },
    );
  }
  const returnToTab = () => act(() => void window.dispatchEvent(new Event('focus')));
  const fetches = () => read.mock.calls.length;
  afterEach(() => {
    mutationGate = null;
    dropAllMarks();
  });

  it('keeps the rows, Load More and total when the refetch of a return fails (AC-4)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: 'C1', totalCount: 9 });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('rows'));
    read.mockRejectedValue(new Error('down'));

    returnToTab();

    await waitFor(() => expect(fetches()).toBe(2));
    await act(async () => {});
    expect(result.current.list.view).toBe('rows');
    expect(result.current.list.items).toEqual(rows(1, 2));
    expect(result.current.list.loadMore?.state).toBe('idle');
    expect(result.current.list.totalCount).toBe(9);
  });

  it('keeps an empty first page Empty when the refetch of a return fails (AC-4)', async () => {
    read.mockResolvedValue({ items: [], nextCursor: null });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('none'));
    read.mockRejectedValue(new Error('down'));

    returnToTab();

    await waitFor(() => expect(fetches()).toBe(2));
    await act(async () => {});
    expect(result.current.list.view).toBe('none');
  });

  it('keeps the rows through two failed returns in a row (AC-4)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: null });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('rows'));
    read.mockRejectedValue(new Error('down'));

    returnToTab();
    await waitFor(() => expect(fetches()).toBe(2));
    await act(async () => {});
    returnToTab();
    await waitFor(() => expect(fetches()).toBe(3));
    await act(async () => {});

    expect(result.current.list.view).toBe('rows');
    expect(result.current.list.items).toEqual(rows(1, 2));
  });

  it("keeps today's path for a failure that ended the session (AC-4)", async () => {
    read.mockResolvedValue({ items: [], nextCursor: null });
    const { result } = setupReread((e) => e instanceof EndedError);
    await waitFor(() => expect(result.current.list.view).toBe('none'));
    read.mockRejectedValue(new EndedError());

    returnToTab();

    await waitFor(() => expect(result.current.list.view).toBe('loading'));
  });

  it("shows the error block when a refetch fails after the tab's own mutation, and again after a return (AC-5)", async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: null });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('rows'));
    read.mockRejectedValue(new Error('down'));

    await act(async () => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.list.view).toBe('error'));
    returnToTab();
    await waitFor(() => expect(fetches()).toBe(3));
    await act(async () => {});

    expect(result.current.list.view).toBe('error');
    expect(result.current.list.items).toEqual([]);
  });

  it('keeps kept rows when the tab then starts a mutation, until that query settles (AC-5)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: null });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('rows'));
    read.mockRejectedValue(new Error('down'));
    returnToTab();
    await waitFor(() => expect(fetches()).toBe(2));
    await act(async () => {});
    expect(result.current.list.view).toBe('rows');

    const gate = deferred<PagedListPage<Row>>();
    read.mockReturnValue(gate.promise);
    await act(async () => result.current.mutation.mutate());
    await waitFor(() => expect(fetches()).toBe(3));
    expect(result.current.list.view).toBe('rows');

    await act(async () => gate.reject(new Error('down')));
    await waitFor(() => expect(result.current.list.view).toBe('error'));
  });

  it('keeps kept rows when the tab starts a mutation during the refetch of a second return, until that refetch settles (AC-5)', async () => {
    read.mockResolvedValue({ items: rows(1, 2), nextCursor: null });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.list.view).toBe('rows'));
    read.mockRejectedValue(new Error('down'));
    returnToTab();
    await waitFor(() => expect(fetches()).toBe(2));
    await act(async () => {});
    expect(result.current.list.view).toBe('rows');

    const refetch = deferred<PagedListPage<Row>>();
    read.mockReturnValue(refetch.promise);
    returnToTab();
    await waitFor(() => expect(fetches()).toBe(3));
    const mutation = deferred<void>();
    mutationGate = mutation.promise;
    await act(async () => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.mutation.isPending).toBe(true));

    expect(result.current.list.view).toBe('rows');
    expect(result.current.list.items).toEqual(rows(1, 2));

    await act(async () => refetch.reject(new Error('down')));
    await waitFor(() => expect(result.current.list.view).toBe('error'));
    await act(async () => mutation.resolve());
  });
});
