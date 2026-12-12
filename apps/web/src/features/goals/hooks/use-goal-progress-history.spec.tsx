import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { useGoalProgressHistory } from './use-goal-progress-history';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/goals/g-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;

const event = (n: number) => ({
  id: `e-${n}`,
  previousProgress: n,
  newProgress: n + 1,
  note: n % 2 === 0 ? `Note ${n}` : null,
  occurredAt: '2026-11-27T16:42:00.000Z',
  timeZone: 'Europe/Kyiv',
  finalized: false,
});
const pageOf = (from: number, to: number, nextCursor: string | null, totalCount: number) =>
  new Response(
    JSON.stringify({
      items: Array.from({ length: to - from + 1 }, (_, i) => event(from + i)),
      nextCursor,
      totalCount,
    }),
    { status: 200 },
  );
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const cursorOf = (call: number) =>
  new URL((fetchMock.mock.calls[call] as [string])[0], 'http://x').searchParams.get('cursor');
const FOURTEEN: Handler = (url) =>
  url.searchParams.get('cursor') === 'C1' ? pageOf(11, 14, null, 14) : pageOf(1, 10, 'C1', 14);

let client: QueryClient;
function Wrapper({ children, locale }: { children: ReactNode; locale?: 'en' | 'uk' }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>{children}</TestProviders>
    </QueryClientProvider>
  );
}

function setup(goalId = 'g-1', locale: 'en' | 'uk' = 'en') {
  const seen = { views: new Set<string>(), loadMore: new Set<string>() };
  const hook = renderHook(
    (id: string) => {
      const history = useGoalProgressHistory(id);
      seen.views.add(history.view);
      if (history.loadMore) seen.loadMore.add(history.loadMore.state);
      return history;
    },
    {
      initialProps: goalId,
      wrapper: ({ children }) => <Wrapper locale={locale}>{children}</Wrapper>,
    },
  );
  return { ...hook, seen };
}
type Hook = { current: ReturnType<typeof useGoalProgressHistory> };
const idle = (result: Hook) => waitFor(() => expect(result.current.loadMore?.state).toBe('idle'));
const activate = (result: Hook) =>
  act(async () => {
    result.current.loadMore?.onActivate();
  });

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = FOURTEEN;
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useGoalProgressHistory rows (US-05-04-web AC-1, AC-2)', () => {
  it('starts loading with no count, then shows the first 10 and "Showing 10 of 14" (AC-2)', async () => {
    const { result } = setup();

    expect(result.current.view).toBe('loading');
    expect(result.current.countText).toBeNull();
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.events).toHaveLength(10);
    expect(result.current.events[0]).toMatchObject({ id: 'e-1', newProgress: 2, finalized: false });
    expect(result.current.countText).toBe('Showing 10 of 14');
    expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
      '/api/goals/g-1/progress-events',
    );
  });

  it('words the count in uk and groups thousands (AC-2)', async () => {
    handler = () => pageOf(1, 10, 'C1', 1234);
    const { result } = setup('g-1', 'uk');

    await waitFor(() => expect(result.current.countText).not.toBeNull());
    expect(result.current.countText?.replace(/\s/g, ' ')).toBe('Показано 10 з 1 234');
  });

  it('adds rows 11-14 with the cursor, reads "Showing 14 of 14" and drops Load more (AC-2)', async () => {
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(result.current.events.map(({ id }) => id)).toEqual(
      Array.from({ length: 14 }, (_, i) => `e-${i + 1}`),
    );
    expect(result.current.countText).toBe('Showing 14 of 14');
    expect(cursorOf(0)).toBeNull();
    expect(cursorOf(1)).toBe('C1');
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('reads "Showing 3 of 3" with no Load more for a single page (AC-2)', async () => {
    handler = () => pageOf(1, 3, null, 3);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.countText).toBe('Showing 3 of 3');
    expect(result.current.loadMore).toBeNull();
  });

  it('counts the rows shown against the total of the last loaded page (AC-2, C2)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? pageOf(11, 12, null, 13) : pageOf(1, 10, 'C1', 14);
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore).toBeNull());
    expect(result.current.countText).toBe('Showing 12 of 13');
  });
});

describe('useGoalProgressHistory none, error and failure (AC-4)', () => {
  it('is none with no count and no Load more for a Goal with no Event (AC-4)', async () => {
    handler = () => pageOf(1, 0, null, 0);
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('none'));
    expect(result.current.events).toEqual([]);
    expect(result.current.countText).toBeNull();
    expect(result.current.loadMore).toBeNull();
  });

  it('is error with no count when the first page fails, once, with no retry of its own (AC-4, D-03-42)', async () => {
    handler = () => status(500, { code: 'unexpected' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    expect(result.current.countText).toBeNull();
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('Try again repeats the read, is pending meanwhile, and shows the rows when it works (AC-4)', async () => {
    handler = () => status(500);
    const { result } = setup();
    await waitFor(() => expect(result.current.view).toBe('error'));
    let resolve!: (response: Response) => void;
    handler = () => new Promise<Response>((r) => (resolve = r));

    await act(async () => result.current.retry.onRetry());

    await waitFor(() => expect(result.current.retry.isPending).toBe(true));
    await act(async () => resolve(pageOf(1, 3, null, 3)));
    await waitFor(() => expect(result.current.view).toBe('rows'));
    expect(result.current.retry.isPending).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the rows and the count when Load more fails, reports failed and does not retry (AC-2, D-03-44)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1' ? status(500) : pageOf(1, 10, 'C1', 14);
    const { result } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(result.current.loadMore?.state).toBe('failed'));
    expect(result.current.view).toBe('rows');
    expect(result.current.events).toHaveLength(10);
    expect(result.current.countText).toBe('Showing 10 of 14');
    await act(() => new Promise((done) => setTimeout(done, 50)));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useGoalProgressHistory Goal change (AC-1)', () => {
  it('reads the route of the Goal it is given, and of the next one after a change (AC-1)', async () => {
    const { result, rerender } = setup('g-1');
    await waitFor(() => expect(result.current.view).toBe('rows'));

    rerender('g-2');

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/goals/g-2/'))).toBe(true),
    );
  });
});

describe('useGoalProgressHistory session end (AC-5, D-03-41)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/goals/g-1', search: '', replace },
    });
    replace.mockReset();
  });

  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'replaces the page once and stays loading, never error or none, for a first-page %s (AC-5)',
    async (code) => {
      handler = () => status(401, { code });
      const { result, seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

      expect(replace).toHaveBeenCalledWith(
        '/api/session/clear?locale=en&returnTo=%2Fen%2Fgoals%2Fg-1',
      );
      expect(result.current.view).toBe('loading');
      expect(seen.views).toEqual(new Set(['loading']));
      expect(result.current.countText).toBeNull();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('redirects on a next page, keeps the rows and the control pending, never failed (AC-5)', async () => {
    handler = (url) =>
      url.searchParams.get('cursor') === 'C1'
        ? status(401, { code: 'session_expired' })
        : pageOf(1, 10, 'C1', 14);
    const { result, seen } = setup();
    await idle(result);

    await activate(result);

    await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
    expect(result.current.view).toBe('rows');
    expect(result.current.loadMore?.state).toBe('pending');
    expect(seen.loadMore.has('failed')).toBe(false);
  });

  it('shows the Error for a 401 with another code (AC-5)', async () => {
    handler = () => status(401, { code: 'other' });
    const { result } = setup();

    await waitFor(() => expect(result.current.view).toBe('error'));
    expect(replace).not.toHaveBeenCalled();
  });
});
