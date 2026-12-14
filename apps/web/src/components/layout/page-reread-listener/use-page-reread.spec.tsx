import {
  hashKey,
  QueryClient,
  QueryClientProvider,
  QueryObserver,
  useMutation,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dropAllMarks, getRereadSnapshot, setRereadHold } from '@/lib/utils/page-reread-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { LeaveGuardContext, type LeaveGuard } from '@/providers/leave-guard-context';
import { fakeLeaveGuard } from '@/test/fake-leave-guard';
import { usePageReread } from './use-page-reread';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

let client: QueryClient;
let guard: LeaveGuard;
let invalidate: ReturnType<typeof vi.spyOn>;
let visibility: DocumentVisibilityState;
const unsubscribes: Array<() => void> = [];

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <LeaveGuardContext value={guard}>{children}</LeaveGuardContext>
    </QueryClientProvider>
  );
}
const mount = () => renderHook(() => usePageReread(), { wrapper: Wrapper });

const visible = () => {
  visibility = 'visible';
  document.dispatchEvent(new Event('visibilitychange'));
};
const hidden = () => {
  visibility = 'hidden';
  document.dispatchEvent(new Event('visibilitychange'));
};
const triggers = {
  visibilitychange: visible,
  focus: () => window.dispatchEvent(new Event('focus')),
  online: () => window.dispatchEvent(new Event('online')),
  'pageshow (persisted)': () =>
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
} as const;
const trigger = (name: keyof typeof triggers = 'focus') => act(() => triggers[name]());
const settled = () => act(async () => {});

function deferred<V = string>() {
  let resolve!: (value: V) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<V>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const marks = () => getRereadSnapshot().marks;
const markOf = (key: readonly unknown[]) => marks().get(hashKey(key));

/** An active query: an observer is subscribed, as a mounted component would be. */
function observe(key: readonly unknown[], queryFn: () => Promise<string>) {
  const observer = new QueryObserver(client, { queryKey: key, queryFn, staleTime: Infinity });
  unsubscribes.push(observer.subscribe(() => {}));
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  guard = fakeLeaveGuard();
  visibility = 'visible';
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    get: () => visibility,
  });
  invalidate = vi.spyOn(client, 'invalidateQueries');
  refresh.mockReset();
});
afterEach(() => {
  for (const unsubscribe of unsubscribes.splice(0)) unsubscribe();
  setRereadHold('test-a', false);
  setRereadHold('test-b', false);
  dropAllMarks();
  Reflect.deleteProperty(document, 'visibilityState');
});

describe('usePageReread triggers (AC-1)', () => {
  it.each(Object.keys(triggers) as Array<keyof typeof triggers>)(
    're-reads once on %s: one invalidation, one refresh (AC-1)',
    async (name) => {
      mount();

      trigger(name);
      await settled();

      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(invalidate).toHaveBeenCalledWith(undefined, { cancelRefetch: false });
      expect(refresh).toHaveBeenCalledTimes(1);
    },
  );

  it('does nothing when the tab becomes hidden (AC-1)', async () => {
    mount();

    act(hidden);
    await settled();

    expect(invalidate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does nothing on a pageshow that is not a bfcache restore (AC-1)', async () => {
    mount();

    act(() => {
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false }));
    });
    await settled();

    expect(invalidate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does not count the focus of an element as a window focus (AC-1)', async () => {
    mount();
    const input = document.createElement('input');
    document.body.append(input);

    act(() => input.focus());
    await settled();
    input.remove();

    expect(invalidate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('joins visibilitychange and focus that arrive together into one re-read (AC-1)', async () => {
    mount();

    act(() => {
      visible();
      window.dispatchEvent(new Event('focus'));
    });
    await settled();

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('re-reads again on the next trigger once the first re-read ended (AC-1)', async () => {
    mount();
    trigger();
    await settled();
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    trigger('online');
    await settled();

    expect(invalidate).toHaveBeenCalledTimes(2);
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it('removes its listeners on unmount (AC-1)', async () => {
    const { unmount } = mount();
    unmount();

    trigger();
    act(visible);
    await settled();

    expect(invalidate).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe('usePageReread holds (AC-2)', () => {
  it('invalidates at once and refreshes once when the only hold is released (AC-2)', async () => {
    mount();
    act(() => setRereadHold('test-a', true));

    trigger();
    await settled();
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();

    act(() => setRereadHold('test-a', false));
    await settled();

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('keeps waiting while a second hold is left (AC-2)', async () => {
    mount();
    act(() => {
      setRereadHold('test-a', true);
      setRereadHold('test-b', true);
    });
    trigger();

    act(() => setRereadHold('test-a', false));
    await settled();
    expect(refresh).not.toHaveBeenCalled();

    act(() => setRereadHold('test-b', false));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });

  it('merges every trigger during a hold into one refresh (AC-2)', async () => {
    mount();
    act(() => setRereadHold('test-a', true));

    trigger('focus');
    trigger('online');
    act(visible);
    act(() => setRereadHold('test-a', false));
    await settled();

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
    expect(invalidate).toHaveBeenCalledTimes(1);
  });

  it('waits for a pending mutation of the tab, then refreshes once (AC-2)', async () => {
    const mutation = deferred();
    const { result } = renderHook(
      () => {
        usePageReread();
        return useMutation({ mutationFn: () => mutation.promise });
      },
      { wrapper: Wrapper },
    );
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isPending).toBe(true));

    trigger();
    await settled();
    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();

    await act(async () => mutation.resolve('done'));

    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));
  });
});

describe('usePageReread marks (AC-4, AC-5)', () => {
  const GOOD = ['reread', 'good'] as const;

  async function loaded(key: readonly unknown[], fn: () => Promise<string>) {
    client.setQueryData(key, 'first', { updatedAt: 1000 });
    observe(key, fn);
    await settled();
  }

  it('marks an active query that shows data as pending, with the state it had (AC-4)', async () => {
    const fetching = deferred();
    await loaded(GOOD, () => fetching.promise);
    mount();

    trigger();

    expect(markOf(GOOD)).toEqual({ phase: 'pending', dataUpdatedAt: 1000, errorUpdateCount: 0 });
  });

  it('settles the mark on the first success or failure, then drops it on the next (AC-4)', async () => {
    const first = deferred();
    await loaded(GOOD, () => first.promise);
    mount();
    trigger();
    first.reject(new Error('down'));
    await settled();

    expect(markOf(GOOD)).toEqual({ phase: 'settled', dataUpdatedAt: 1000, errorUpdateCount: 1 });

    const second = deferred();
    observe(GOOD, () => second.promise);
    act(() => void client.refetchQueries({ queryKey: GOOD }));
    second.resolve('again');
    await settled();

    expect(markOf(GOOD)).toBeUndefined();
  });

  it('marks again a query that shows kept data after a background failure (AC-5)', async () => {
    const first = deferred();
    await loaded(GOOD, () => first.promise);
    mount();
    trigger();
    first.reject(new Error('down'));
    await settled();
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(1));

    trigger('online');

    expect(markOf(GOOD)?.phase).toBe('pending');
  });

  it('does not mark a query that shows its error block (AC-5)', async () => {
    const key = ['reread', 'error'] as const;
    observe(key, () => Promise.reject(new Error('down')));
    await settled();
    expect(client.getQueryState(key)?.status).toBe('error');
    mount();

    trigger();

    expect(markOf(key)).toBeUndefined();
  });

  it('does not mark a query that is fetching at the trigger (AC-4)', async () => {
    const running = deferred();
    await loaded(GOOD, () => running.promise);
    act(() => void client.refetchQueries({ queryKey: GOOD }));
    mount();

    trigger();

    expect(markOf(GOOD)).toBeUndefined();
  });

  it('marks nothing while a mutation of the tab is pending at the trigger (AC-5)', async () => {
    const fetching = deferred();
    await loaded(GOOD, () => fetching.promise);
    const { result } = renderHook(
      () => {
        usePageReread();
        return useMutation({ mutationFn: () => new Promise<string>(() => {}) });
      },
      { wrapper: Wrapper },
    );
    act(() => result.current.mutate());
    await waitFor(() => expect(result.current.isPending).toBe(true));

    trigger();

    expect(markOf(GOOD)).toBeUndefined();
  });

  it('drops the mark of a query removed from the cache (AC-4)', async () => {
    const fetching = deferred();
    await loaded(GOOD, () => fetching.promise);
    mount();
    trigger();
    expect(markOf(GOOD)).toBeDefined();

    act(() => client.removeQueries({ queryKey: GOOD }));

    expect(markOf(GOOD)).toBeUndefined();
  });

  it('drops the pending marks and keeps the settled ones when the tab starts a mutation (AC-5)', async () => {
    const settledKey = ['reread', 'settled'] as const;
    const pendingKey = ['reread', 'pending'] as const;
    const failing = deferred();
    const waiting = deferred();
    await loaded(settledKey, () => failing.promise);
    await loaded(pendingKey, () => waiting.promise);
    mount();
    trigger();
    failing.reject(new Error('down'));
    await settled();
    expect(markOf(settledKey)?.phase).toBe('settled');
    expect(markOf(pendingKey)?.phase).toBe('pending');

    act(() => {
      client.getMutationCache().build(client, { mutationFn: () => new Promise<string>(() => {}) });
    });

    expect(markOf(settledKey)?.phase).toBe('settled');
    expect(markOf(pendingKey)).toBeUndefined();
  });

  it('drops every mark on unmount (AC-4)', async () => {
    const fetching = deferred();
    await loaded(GOOD, () => fetching.promise);
    const { unmount } = mount();
    trigger();
    expect(marks().size).toBe(1);

    unmount();

    expect(marks().size).toBe(0);
  });
});

describe('usePageReread leave guard (AC-6)', () => {
  it('marks the history sentinel again once, when its refresh ended (AC-6)', async () => {
    mount();

    trigger();
    await settled();

    await waitFor(() => expect(guard.remarkSentinel).toHaveBeenCalledTimes(1));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('does not mark it while the refresh is still held back (AC-6)', async () => {
    mount();
    act(() => setRereadHold('test-a', true));

    trigger();
    await settled();

    expect(guard.remarkSentinel).not.toHaveBeenCalled();
  });

  it('does not mark it when no refresh ran (AC-6)', async () => {
    mount();

    act(hidden);
    await settled();

    expect(guard.remarkSentinel).not.toHaveBeenCalled();
  });
});
