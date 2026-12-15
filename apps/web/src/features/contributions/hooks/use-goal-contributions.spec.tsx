import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import type { Locale } from '@/features/i18n';
import { PageRereadListener } from '@/components/layout/page-reread-listener';
import { dropAllMarks } from '@/lib/utils/page-reread-store';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { useGoalContributions } from './use-goal-contributions';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;
let client: QueryClient;
let locale: Locale;

const GOAL = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const PROJECT = '0f8fad5b-d9cb-469f-a165-70867728950e';
const TODAY = '2026-11-28';
const entry = (n: number) => ({
  id: `c-${n}`,
  date: '2026-11-23',
  durationMinutes: 30,
  note: null,
  version: 1,
  weekFinalized: false,
  goal: { id: GOAL, name: 'Run', archived: false, completed: false },
  project: { id: PROJECT, name: 'Health Plan', archived: false },
});
const json = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });
const total = (totalMinutes: number, count: number) => json(200, { totalMinutes, count });
const latest = (...ids: number[]) => json(200, { items: ids.map(entry) });
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const route = (answers: { total?: Handler; latest?: Handler }): Handler => {
  return (url) => {
    if (url.pathname === '/api/contributions/total')
      return (answers.total ?? (() => total(130, 3)))(url);
    return (answers.latest ?? (() => latest(1, 2)))(url);
  };
};
const calls = (path: string) =>
  fetchMock.mock.calls
    .map(([input]) => new URL(String(input), 'http://x'))
    .filter((url) => url.pathname === path);

function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>{children}</TestProviders>
    </QueryClientProvider>
  );
}
function setup(today: string | null = TODAY, projectId: string | null = PROJECT) {
  const seen = new Set<string>();
  const hook = renderHook(
    () => {
      const state = useGoalContributions(GOAL, projectId, today);
      seen.add(state.view);
      return state;
    },
    { wrapper: Wrapper },
  );
  return { ...hook, seen };
}

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  locale = 'en';
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = route({});
  refresh.mockReset();
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useGoalContributions populated (US-04-11-web AC-1, AC-2)', () => {
  it('starts loading, then shows the total, the count of the total and the entries (AC-1)', async () => {
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toEqual({
      view: 'populated',
      totalText: '2 h 10 min',
      countText: '3 contributions',
      entries: [entry(1), entry(2)],
      href: `/en/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
    });
  });

  it('takes the count from the total, not from the rows loaded (AC-1, R1)', async () => {
    handler = route({ total: () => total(600, 12), latest: () => latest(1, 2, 3, 4, 5) });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toMatchObject({ countText: '12 contributions', totalText: '10 h' });
  });

  it.each([
    ['en', 1, '1 contribution'],
    ['en', 2, '2 contributions'],
    ['uk', 1, '1 внесок'],
    ['uk', 2, '2 внески'],
    ['uk', 5, '5 внесків'],
    ['uk', 21, '21 внесок'],
  ] as const)('writes the %s count %i as "%s" (AC-1, ADR-020)', async (loc, count, text) => {
    locale = loc;
    handler = route({ total: () => total(60, count) });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toMatchObject({ countText: text });
  });

  it('formats the duration and the link for uk (AC-1, AC-2)', async () => {
    locale = 'uk';

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toMatchObject({
      totalText: '2 год 10 хв',
      href: `/uk/contributions?to=${TODAY}&projectId=${PROJECT}&goalId=${GOAL}`,
    });
  });

  it('links to the list without from (AC-2)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    const href = (result.current as { href: string }).href;
    expect(new URL(href, 'http://x').searchParams.has('from')).toBe(false);
  });

  it('links without projectId, and not hidden, when the Project is unknown (AC-5)', async () => {
    const { result } = setup(TODAY, null);

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toMatchObject({
      href: `/en/contributions?to=${TODAY}&goalId=${GOAL}`,
    });
  });

  it('sends no projectId in the total and latest reads or their keys, with a Project given (AC-6)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    for (const path of ['/api/contributions/total', '/api/contributions/latest']) {
      expect(calls(path)[0]!.searchParams.has('projectId')).toBe(false);
    }
    for (const key of client
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey)) {
      expect(JSON.stringify(key)).not.toContain(PROJECT);
    }
  });

  it('stays populated, with no entries, for a count above 0 and no items (F2)', async () => {
    handler = route({ latest: () => latest() });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(result.current).toMatchObject({ entries: [], countText: '3 contributions' });
  });

  it('reads the total and the entries once each with goalId and the api today only (AC-1)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(calls('/api/contributions/total')).toHaveLength(1);
    expect(calls('/api/contributions/latest')).toHaveLength(1);
    for (const path of ['/api/contributions/total', '/api/contributions/latest']) {
      expect(Object.fromEntries(calls(path)[0]!.searchParams)).toEqual({ goalId: GOAL, to: TODAY });
    }
  });

  it('keys both reads under the Contributions prefix, outside list (AC-1, ADR-019)', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('populated'));

    const keys = client
      .getQueryCache()
      .getAll()
      .map((query) => query.queryKey);

    expect(keys).toEqual(
      expect.arrayContaining([
        ['contributions', 'total', { goalId: GOAL, to: TODAY }],
        ['contributions', 'latest', { goalId: GOAL, to: TODAY }],
      ]),
    );
    expect(keys).toHaveLength(2);
  });
});

describe('useGoalContributions empty (US-04-11-web AC-3)', () => {
  it('is empty for count 0 once the entries answered with no items (AC-3)', async () => {
    handler = route({ total: () => total(0, 0), latest: () => latest() });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('empty'));
  });

  it('is empty for count 0 while the entries read is still pending (AC-3, A1)', async () => {
    const pending = deferred();
    handler = route({ total: () => total(0, 0), latest: () => pending.promise });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('empty'));
    expect(calls('/api/contributions/latest')).toHaveLength(1);
    pending.resolve(latest());
  });
});

describe('useGoalContributions error precedence (US-04-11-web AC-4)', () => {
  it('is error for count 0 with a failed entries read, never empty (AC-4, F1)', async () => {
    handler = route({ total: () => total(0, 0), latest: () => json(500, { code: 'unexpected' }) });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    await act(async () => {});
    expect(result.current.view).toBe('error');
  });

  it('is error for a failed total with entries that read fine (AC-4)', async () => {
    handler = route({ total: () => json(500, { code: 'unexpected' }) });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
  });

  it('is error for failed entries with a total that read fine (AC-4)', async () => {
    handler = route({ latest: () => json(500, { code: 'unexpected' }) });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
  });

  it('is error for a network failure of either read (AC-4)', async () => {
    fetchMock.mockImplementation(async () => {
      throw new TypeError('network');
    });

    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
  });

  it('is error and reads nothing when today is null (AC-4, C2)', async () => {
    const { result } = setup(null);

    expect(result.current.view).toBe('error');
    await act(async () => {});
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('useGoalContributions Try again (US-04-11-web AC-4, F3)', () => {
  it('refreshes the router, not a query, when today is null (AC-4)', async () => {
    const { result } = setup(null);

    await act(async () => {
      (result.current as { retry: { onRetry: () => void } }).retry.onRetry();
    });

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('refetches only the failed read and shows pending while it runs (AC-4, F3)', async () => {
    handler = route({ latest: () => json(500, { code: 'unexpected' }) });
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    expect((result.current as { retry: { isPending: boolean } }).retry.isPending).toBe(false);
    const again = deferred();
    handler = route({ latest: () => again.promise });

    act(() => {
      (result.current as { retry: { onRetry: () => void } }).retry.onRetry();
    });

    await waitFor(() =>
      expect((result.current as { retry: { isPending: boolean } }).retry.isPending).toBe(true),
    );
    again.resolve(latest(1, 2));
    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(calls('/api/contributions/total')).toHaveLength(1);
    expect(calls('/api/contributions/latest')).toHaveLength(2);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refetches both reads when both failed (AC-4, F3)', async () => {
    handler = route({
      total: () => json(500, { code: 'unexpected' }),
      latest: () => json(500, { code: 'unexpected' }),
    });
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    handler = route({});

    await act(async () => {
      (result.current as { retry: { onRetry: () => void } }).retry.onRetry();
    });

    await waitFor(() => expect(result.current.view).toBe('populated'));
    expect(calls('/api/contributions/total')).toHaveLength(2);
    expect(calls('/api/contributions/latest')).toHaveLength(2);
  });
});

describe('useGoalContributions ended session (US-04-11-web AC-6)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/goals/g-1', search: '', replace },
    });
    replace.mockReset();
  });

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'replaces the page and stays loading, never error or empty, for a total %s (AC-6)',
    async (code) => {
      handler = route({ total: () => json(401, { code }) });

      const { result, seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalled());
      expect(replace).toHaveBeenCalledWith(
        '/api/session/clear?locale=en&returnTo=%2Fen%2Fgoals%2Fg-1',
      );
      expect(result.current.view).toBe('loading');
      expect(seen).toEqual(new Set(['loading']));
    },
  );

  it('stays loading when the entries read ends the session (AC-6)', async () => {
    handler = route({ latest: () => json(401, { code: 'session_expired' }) });

    const { result, seen } = setup();

    await waitFor(() => expect(replace).toHaveBeenCalled());
    expect(result.current.view).toBe('loading');
    expect(seen.has('error')).toBe(false);
  });
});

describe('useGoalContributions background re-read (US-05-15-web AC-4, AC-5)', () => {
  const down = () => json(500, { code: 'unexpected' });

  let seenViews: Set<string>;

  /** The hook with the layout's listener beside it and a mutation of the tab. */
  function setupReread() {
    seenViews = new Set<string>();
    return renderHook(
      () => {
        const state = useGoalContributions(GOAL, PROJECT, TODAY);
        seenViews.add(state.view);
        const mutation = useMutation({
          mutationFn: async () => {},
          onSuccess: () => client.invalidateQueries({ queryKey: ['contributions'] }),
        });
        return { state, mutation };
      },
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={client}>
            <TestProviders locale={locale}>
              <PageRereadListener />
              {children}
            </TestProviders>
          </QueryClientProvider>
        ),
      },
    );
  }
  const returnToTab = () => act(() => void window.dispatchEvent(new Event('focus')));
  afterEach(() => {
    dropAllMarks();
  });

  it('keeps the populated section when the reads of a return fail (AC-4)', async () => {
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('populated'));
    const shown = result.current.state;
    handler = route({ total: down, latest: down });

    returnToTab();

    await waitFor(() => expect(calls('/api/contributions/total')).toHaveLength(2));
    await act(async () => {});
    expect(result.current.state).toEqual(shown);
    expect(refresh).toHaveBeenCalled();
  });

  it('keeps the populated section when only the entries read fails on a return (AC-4)', async () => {
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('populated'));
    const shown = result.current.state;
    handler = route({ latest: down });

    returnToTab();

    await waitFor(() => expect(calls('/api/contributions/latest')).toHaveLength(2));
    await act(async () => {});
    expect(result.current.state).toEqual(shown);
  });

  it('keeps Empty for a count of 0 when the total fails on a return (AC-4)', async () => {
    handler = route({ total: () => total(0, 0), latest: () => latest() });
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('empty'));
    handler = route({ total: down, latest: down });

    returnToTab();

    await waitFor(() => expect(calls('/api/contributions/total')).toHaveLength(2));
    await act(async () => {});
    expect(result.current.state.view).toBe('empty');
  });

  /** A return whose reads all fail; waits until the listener's re-read is over. */
  async function failedReturn(reads: number) {
    handler = route({ total: down, latest: down });
    returnToTab();
    await waitFor(() => expect(calls('/api/contributions/total')).toHaveLength(reads));
    await waitFor(() => expect(refresh).toHaveBeenCalledTimes(reads - 1));
    await act(async () => {});
  }

  it('keeps the populated section over two failed returns in a row, never the error block (AC-4)', async () => {
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('populated'));
    const shown = result.current.state;
    await failedReturn(2);

    await failedReturn(3);

    expect(result.current.state).toEqual(shown);
    expect(seenViews.has('error')).toBe(false);
  });

  it('never shows the error block on a successful return after a kept failure (AC-4)', async () => {
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('populated'));
    await failedReturn(2);
    handler = route({ total: () => total(190, 4), latest: () => latest(3, 1) });

    returnToTab();

    await waitFor(() =>
      expect(result.current.state).toMatchObject({ countText: '4 contributions' }),
    );
    expect(result.current.state).toMatchObject({
      view: 'populated',
      entries: [entry(3), entry(1)],
    });
    expect(seenViews.has('error')).toBe(false);
  });

  it("shows the error block when the reads fail after the tab's own mutation, and again after a return (AC-5)", async () => {
    const { result } = setupReread();
    await waitFor(() => expect(result.current.state.view).toBe('populated'));
    handler = route({ total: down, latest: down });

    await act(async () => result.current.mutation.mutate());
    await waitFor(() => expect(result.current.state.view).toBe('error'));
    returnToTab();
    await waitFor(() => expect(calls('/api/contributions/total')).toHaveLength(3));
    await act(async () => {});

    expect(result.current.state.view).toBe('error');
  });
});
