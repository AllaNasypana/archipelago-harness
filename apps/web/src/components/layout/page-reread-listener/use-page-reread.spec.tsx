import {
  hashKey,
  QueryClient,
  QueryClientProvider,
  QueryObserver,
  useMutation,
} from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { toast } from 'sonner';
import { dropAllMarks, getRereadSnapshot, setRereadHold } from '@/lib/utils/page-reread-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { LeaveGuardContext, type LeaveGuard } from '@/providers/leave-guard-context';
import { fakeLeaveGuard } from '@/test/fake-leave-guard';
import { goOffline, goOnline, resetOnline } from '@/test/offline';
import { getRevision } from './get-revision';
import { isPageRereadQuery } from './mark-active-queries';
import { usePageReread } from './use-page-reread';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
// Setup only: no poll answers unless a case says so.
vi.mock('./get-revision', () => ({ getRevision: vi.fn(() => new Promise(() => {})) }));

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
  vi.mocked(getRevision)
    .mockReset()
    .mockImplementation(() => new Promise(() => {}));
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
      expect(invalidate).toHaveBeenCalledWith(
        { predicate: isPageRereadQuery },
        { cancelRefetch: false },
      );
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

describe('usePageReread revision poll (AC-1 to AC-5, AC-7)', () => {
  const POLL_MS = 5000;
  const KEY = ['reread', 'poll'] as const;
  let isHidden: boolean;
  let isOnline: boolean;
  let answers: Array<ReturnType<typeof deferred<string | null>>>;

  const fetches = () => vi.mocked(getRevision).mock.calls.length;
  const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  /** Resolves the poll sent last. */
  const reply = (value: string | null) => act(async () => answers.at(-1)?.resolve(value));
  /** One poll round: the tick, then the answer. */
  async function poll(value: string | null) {
    await advance(POLL_MS);
    await reply(value);
  }
  const rereads = () => ({
    invalidated: invalidate.mock.calls.length,
    refreshed: refresh.mock.calls.length,
  });
  const setHidden = (value: boolean) => {
    isHidden = value;
    visibility = value ? 'hidden' : 'visible';
    act(() => document.dispatchEvent(new Event('visibilitychange')));
  };
  const setOnline = (value: boolean) => {
    isOnline = value;
    act(() => window.dispatchEvent(new Event(value ? 'online' : 'offline')));
  };
  function mountWithMutation() {
    const mutation = deferred();
    const view = renderHook(
      () => {
        usePageReread();
        return useMutation({ mutationFn: () => mutation.promise });
      },
      { wrapper: Wrapper },
    );
    return { ...view, mutation };
  }

  beforeEach(() => {
    vi.useFakeTimers();
    isHidden = false;
    isOnline = true;
    answers = [];
    Object.defineProperty(document, 'hidden', { configurable: true, get: () => isHidden });
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => isOnline });
    vi.mocked(getRevision).mockImplementation(() => {
      const answer = deferred<string | null>();
      answers.push(answer);
      return answer.promise;
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(document, 'hidden');
    Reflect.deleteProperty(navigator, 'onLine');
    act(() => {
      toast.dismiss();
    });
  });

  it('sends the first poll 5 s after mounting and one every 5 s, none at once (AC-5)', async () => {
    mount();
    expect(fetches()).toBe(0);

    await advance(POLL_MS - 1);
    expect(fetches()).toBe(0);

    await advance(1);
    expect(fetches()).toBe(1);
    await reply('1');

    await advance(POLL_MS - 1);
    expect(fetches()).toBe(1);
    await advance(1);
    expect(fetches()).toBe(2);
  });

  it('adopts the first answer as the baseline: no invalidation, no refresh (AC-2)', async () => {
    mount();

    await poll('7');

    expect(fetches()).toBe(1);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it('re-reads once, as on return, when an answer differs from the baseline (AC-1)', async () => {
    mount();
    await poll('7');

    await poll('8');

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(invalidate).toHaveBeenCalledWith(
      { predicate: isPageRereadQuery },
      { cancelRefetch: false },
    );
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('takes the new value as the baseline: the same value again re-reads nothing (AC-1)', async () => {
    mount();
    await poll('7');
    await poll('8');

    await poll('8');

    expect(rereads()).toEqual({ invalidated: 1, refreshed: 1 });
  });

  it('re-reads nothing when an answer equals the baseline (AC-1)', async () => {
    mount();
    await poll('7');

    await poll('7');
    await poll('7');

    expect(fetches()).toBe(3);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it('marks an active query that shows data as pending, with the state it had, on a change (AC-1)', async () => {
    client.setQueryData(KEY, 'first', { updatedAt: 1000 });
    observe(KEY, () => new Promise<string>(() => {}));
    await act(async () => {});
    mount();
    await poll('7');
    expect(markOf(KEY)).toBeUndefined();

    await poll('8');

    expect(markOf(KEY)).toEqual({ phase: 'pending', dataUpdatedAt: 1000, errorUpdateCount: 0 });
  });

  it('invalidates at once on a change but refreshes only when the hold is released (AC-1)', async () => {
    mount();
    await poll('7');
    act(() => setRereadHold('test-a', true));

    await poll('8');
    expect(rereads()).toEqual({ invalidated: 1, refreshed: 0 });

    await act(async () => setRereadHold('test-a', false));

    expect(rereads()).toEqual({ invalidated: 1, refreshed: 1 });
  });

  it('keeps the baseline of a poll-started re-read, and re-reads a change that arrived while it was due, once (AC-1, AC-4)', async () => {
    mount();
    await poll('A');
    act(() => setRereadHold('test-a', true));
    await poll('B');
    expect(rereads()).toEqual({ invalidated: 1, refreshed: 0 });

    await poll('C');
    expect(rereads()).toEqual({ invalidated: 1, refreshed: 0 });

    await act(async () => setRereadHold('test-a', false));
    expect(refresh).toHaveBeenCalledTimes(1);

    await poll('C');
    expect(rereads()).toEqual({ invalidated: 2, refreshed: 2 });

    await poll('C');
    expect(rereads()).toEqual({ invalidated: 2, refreshed: 2 });
  });

  it('adopts the answer after a return trigger that started a re-read, without a second one (AC-2)', async () => {
    mount();
    await poll('7');
    trigger();
    await act(async () => {});
    expect(rereads()).toEqual({ invalidated: 1, refreshed: 1 });

    await poll('8');

    expect(rereads()).toEqual({ invalidated: 1, refreshed: 1 });
    await poll('9');
    expect(rereads()).toEqual({ invalidated: 2, refreshed: 2 });
  });

  it('keeps the baseline when a return trigger is dropped, so a change it hides re-reads once (AC-2, AC-4)', async () => {
    mount();
    await poll('A');
    act(() => setRereadHold('test-a', true));
    await poll('B');
    trigger('online');
    expect(invalidate).toHaveBeenCalledTimes(1);

    await poll('C');
    expect(invalidate).toHaveBeenCalledTimes(1);

    await act(async () => setRereadHold('test-a', false));
    await poll('C');

    expect(rereads()).toEqual({ invalidated: 2, refreshed: 2 });
  });

  it('sends no poll while a mutation of the tab is pending, then adopts the next answer (AC-3)', async () => {
    const { result, mutation } = mountWithMutation();
    await poll('7');
    expect(fetches()).toBe(1);
    act(() => result.current.mutate());
    await act(async () => {});

    await advance(POLL_MS * 3);
    expect(fetches()).toBe(1);

    await act(async () => mutation.resolve('done'));
    await poll('9');

    expect(fetches()).toBe(2);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it('ignores a changed answer that arrives while a mutation is pending, and adopts the first poll after it (AC-3)', async () => {
    const { result, mutation } = mountWithMutation();
    await poll('A');
    await advance(POLL_MS);
    expect(fetches()).toBe(2);
    act(() => result.current.mutate());
    await act(async () => {});

    await reply('B');
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });

    await act(async () => mutation.resolve('done'));
    await poll('C');
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });

    await poll('C');
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it('sends no second request while one is in flight (AC-5)', async () => {
    mount();
    await advance(POLL_MS);
    await advance(POLL_MS * 2);
    expect(fetches()).toBe(1);

    await reply('1');
    await advance(POLL_MS);

    expect(fetches()).toBe(2);
  });

  it.each([
    ['hidden', () => setHidden(true), () => setHidden(false)],
    ['offline', () => setOnline(false), () => setOnline(true)],
  ])(
    'sends no poll while %s, and the next one 5 s after it is back, never at once (AC-5)',
    async (_name, leave, back) => {
      mount();
      await poll('1');
      expect(fetches()).toBe(1);

      leave();
      await advance(POLL_MS * 4);
      expect(fetches()).toBe(1);

      back();
      await advance(0);
      expect(fetches()).toBe(1);
      await advance(POLL_MS - 1);
      expect(fetches()).toBe(1);
      await advance(1);
      expect(fetches()).toBe(2);
    },
  );

  it('starts the 5 s count again on a return, not from the old tick (AC-5)', async () => {
    mount();
    await advance(POLL_MS - 1000);
    setHidden(true);
    await advance(POLL_MS * 2);
    setHidden(false);

    await advance(POLL_MS - 1);
    expect(fetches()).toBe(0);
    await advance(1);
    expect(fetches()).toBe(1);
  });

  it('keeps the interval through a re-render: the poll still comes at 5 s (AC-5)', async () => {
    mount();

    await advance(4000);
    act(() => setRereadHold('test-a', true));
    await advance(999);
    expect(fetches()).toBe(0);
    await advance(1);

    expect(fetches()).toBe(1);
  });

  it('ignores an answer that comes after the tab went hidden (AC-5)', async () => {
    mount();
    await poll('7');
    await advance(POLL_MS);

    setHidden(true);
    await reply('8');

    expect(fetches()).toBe(2);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it.each([
    ['a failed poll', null],
    ['a poll that is the baseline again', '7'],
  ])(
    'shows nothing for %s: no invalidation, refresh, toast or location change, the next poll 5 s later (AC-7)',
    async (_name, value) => {
      const href = window.location.href;
      mount();
      await poll('7');

      await poll(value);

      expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
      expect(toast.getToasts()).toHaveLength(0);
      expect(window.location.href).toBe(href);
      await advance(POLL_MS - 1);
      expect(fetches()).toBe(2);
      await advance(1);
      expect(fetches()).toBe(3);
    },
  );

  it('keeps the baseline over a failed poll: a changed answer after it re-reads (AC-7)', async () => {
    mount();
    await poll('7');
    await poll(null);

    await poll('8');

    expect(rereads()).toEqual({ invalidated: 1, refreshed: 1 });
  });

  it('adopts the first answer that counts when the first poll failed (AC-7)', async () => {
    mount();
    await poll(null);

    await poll('7');

    expect(fetches()).toBe(2);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });

  it('clears the timer on unmount (AC-5)', async () => {
    const { unmount } = mount();
    await advance(POLL_MS);
    expect(fetches()).toBe(1);

    unmount();
    await advance(POLL_MS * 4);

    expect(fetches()).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('re-reads nothing for a changed answer that arrives after unmount (AC-1)', async () => {
    const { unmount } = mount();
    await poll('7');
    await advance(POLL_MS);

    unmount();
    await reply('8');

    expect(fetches()).toBe(2);
    expect(rereads()).toEqual({ invalidated: 0, refreshed: 0 });
  });
});

describe('usePageReread leaves a query that opts out (US-06-22-web AC-7)', () => {
  const OUT = ['reread', 'opt-out'] as const;
  const IN = ['reread', 'in'] as const;

  async function twoQueries() {
    const opted = vi.fn(async () => 'out-new');
    const other = vi.fn(async () => 'in-new');
    const specs = [
      [OUT, opted, { pageReread: false }],
      [IN, other, { pageReread: true }],
    ] as const;
    for (const [key, queryFn, meta] of specs) {
      client.setQueryData(key, 'first', { updatedAt: 1000 });
      const observer = new QueryObserver(client, {
        queryKey: key,
        queryFn,
        staleTime: Infinity,
        meta,
      });
      unsubscribes.push(observer.subscribe(() => {}));
    }
    await settled();
    return { opted, other };
  }

  it.each(Object.keys(triggers) as Array<keyof typeof triggers>)(
    'on %s leaves it unfetched and unmarked, and still invalidates and marks the others (AC-7)',
    async (name) => {
      const { opted, other } = await twoQueries();
      mount();

      trigger(name);
      await settled();

      expect(opted).not.toHaveBeenCalled();
      expect(markOf(OUT)).toBeUndefined();
      expect(other).toHaveBeenCalledTimes(1);
      expect(markOf(IN)).toBeDefined();
      expect(refresh).toHaveBeenCalledTimes(1);
    },
  );
});

describe('usePageReread offline (AC-4, AC-6, D-06-40)', () => {
  afterEach(resetOnline);

  const offlineTriggers = ['focus', 'visibilitychange', 'pageshow (persisted)'] as const;

  it.each(offlineTriggers)(
    'on %s offline invalidates the queries and holds the refresh (AC-4)',
    async (name) => {
      mount();
      goOffline();

      trigger(name);
      await settled();

      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(refresh).not.toHaveBeenCalled();
    },
  );

  it('does not refresh when the last hold ends while offline (AC-4)', async () => {
    act(() => setRereadHold('test-a', true));
    mount();
    trigger();
    goOffline();

    await act(async () => setRereadHold('test-a', false));

    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once when the connection returns (AC-4)', async () => {
    mount();
    goOffline();
    trigger();
    await settled();

    goOnline();
    trigger('online');
    await settled();

    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('after the connection returns waits for a hold, then refreshes once (AC-4)', async () => {
    mount();
    goOffline();
    trigger();
    await settled();
    act(() => setRereadHold('test-a', true));

    goOnline();
    trigger('online');
    await settled();
    expect(refresh).not.toHaveBeenCalled();

    await act(async () => setRereadHold('test-a', false));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('re-reads on online although a listener that re-renders the hook ran first (AC-6)', async () => {
    let rerender: (next: (count: number) => number) => void = () => {};
    // The browser lets React commit between listeners: this one re-renders inside the dispatch.
    const rerenderInDispatch = () => flushSync(() => rerender((count) => count + 1));
    window.addEventListener('online', rerenderInDispatch);
    renderHook(
      () => {
        [, rerender] = useState(0);
        usePageReread();
      },
      { wrapper: Wrapper },
    );

    trigger('online');
    await settled();
    window.removeEventListener('online', rerenderInDispatch);

    expect(invalidate).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});
