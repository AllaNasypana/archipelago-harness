import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import {
  archiveWeeksLine,
  completeWeeksLine,
  IMPACT_WEEKS,
  STAYS_LINE,
} from '@/test/fixtures/goal-impact';
import { goOffline, networkDown, resetOnline } from '@/test/offline';
import { TestProviders } from '@/test/render-with-i18n';
import { useGoalImpact } from './use-goal-impact';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/goals/g-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;
let client: QueryClient;

const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
const status = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
const held = () => {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((done) => (resolve = done));
  return { promise, resolve };
};

type Args = { goalId: string; kind: 'archive' | 'completion'; isOpen: boolean };
function Wrapper({ children, locale }: { children: ReactNode; locale?: 'en' | 'uk' }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders locale={locale}>{children}</TestProviders>
    </QueryClientProvider>
  );
}

function setup(args: Partial<Args> = {}, locale: 'en' | 'uk' = 'en') {
  const seen = new Set<string>();
  const hook = renderHook(
    (props: Args) => {
      const impact = useGoalImpact(props);
      seen.add(impact.state);
      return impact;
    },
    {
      initialProps: { goalId: 'g-1', kind: 'archive', isOpen: true, ...args } as Args,
      wrapper: ({ children }) => <Wrapper locale={locale}>{children}</Wrapper>,
    },
  );
  return { ...hook, seen };
}
const settle = () => act(() => new Promise((done) => setTimeout(done, 50)));

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = () => ok({ weeks: [] });
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetOnline();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useGoalImpact read (US-06-21-web AC-1, AC-2, AC-3)', () => {
  it('starts loading with no lines, then is ready with the archive weeks line (AC-1, AC-3)', async () => {
    handler = () => ok({ weeks: IMPACT_WEEKS.slice(0, 2) });
    const { result } = setup();

    expect(result.current.state).toBe('loading');
    expect(result.current.lines).toEqual([]);
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.lines).toEqual([archiveWeeksLine('en', 2)]);
    expect(result.current.isRetrying).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
      '/api/focus/impact/goal-archive/g-1',
    );
  });

  it('reads the completion route and gives the stays line, then the weeks line (AC-2)', async () => {
    handler = () => ok({ weeks: IMPACT_WEEKS.slice(0, 1), staysInCurrentWeek: true });
    const { result } = setup({ kind: 'completion' });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.lines).toEqual([STAYS_LINE.en, completeWeeksLine('en', 1)]);
    expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
      '/api/focus/impact/goal-completion/g-1',
    );
  });

  it('words the lines in the active locale (AC-1)', async () => {
    handler = () => ok({ weeks: IMPACT_WEEKS.slice(0, 5) });
    const { result } = setup({}, 'uk');

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.lines).toEqual([archiveWeeksLine('uk', 5)]);
  });

  it('is ready with no lines when no Week is affected (AC-1)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.lines).toEqual([]);
  });

  it('reads nothing while closed, and reads when it opens (AC-3)', async () => {
    const { result, rerender } = setup({ isOpen: false });

    await settle();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.state).toBe('loading');

    rerender({ goalId: 'g-1', kind: 'archive', isOpen: true });
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reads again on every opening and never shows an earlier answer meanwhile (AC-3)', async () => {
    handler = () => ok({ weeks: IMPACT_WEEKS.slice(0, 2) });
    const { result, rerender, seen } = setup();
    await waitFor(() => expect(result.current.state).toBe('ready'));
    rerender({ goalId: 'g-1', kind: 'archive', isOpen: false });
    const next = held();
    handler = () => next.promise;
    seen.clear();

    rerender({ goalId: 'g-1', kind: 'archive', isOpen: true });

    expect(result.current.state).toBe('loading');
    expect(result.current.lines).toEqual([]);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(seen).toEqual(new Set(['loading']));
    await act(async () => next.resolve(ok({ weeks: IMPACT_WEEKS.slice(0, 1) })));
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.lines).toEqual([archiveWeeksLine('en', 1)]);
  });

  it('reads the Goal it is given, and loads again for the next one (AC-3)', async () => {
    const { result, rerender } = setup({ goalId: 'g-1' });
    await waitFor(() => expect(result.current.state).toBe('ready'));
    const next = held();
    handler = () => next.promise;

    rerender({ goalId: 'g-2', kind: 'archive', isOpen: true });

    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/goal-archive/g-2'))).toBe(
        true,
      ),
    );
    expect(result.current.state).toBe('loading');
  });
});

describe('useGoalImpact failure and retry (AC-4)', () => {
  it.each([
    ['a 500', () => status(500, { code: 'unexpected' })],
    ['a 403', () => status(403, { code: 'forbidden' })],
    ['a 404', () => status(404, { code: 'goal_not_found' })],
    ['an unreadable 200', () => ok({ weeks: 'x' })],
    ['a non-JSON 200', () => new Response('<html>', { status: 200 })],
  ])('is failed for %s, with one read and no retry of its own (AC-4)', async (_name, answer) => {
    handler = answer;
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('failed'));
    expect(result.current.lines).toEqual([]);
    expect(result.current.isRetrying).toBe(false);
    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('is failed for a network error (AC-4)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('failed'));
  });

  it('fails at once, instead of waiting for the connection, while offline (AC-4)', async () => {
    goOffline();
    fetchMock.mockImplementation(networkDown);
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('failed'));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries: stays failed and retrying meanwhile, then is ready (AC-4)', async () => {
    handler = () => status(500);
    const { result, seen } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    const next = held();
    handler = () => next.promise;
    seen.clear();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    expect(result.current.state).toBe('failed');
    expect(seen).toEqual(new Set(['failed']));
    await act(async () => next.resolve(ok({ weeks: IMPACT_WEEKS.slice(0, 1) })));
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.isRetrying).toBe(false);
    expect(result.current.lines).toEqual([archiveWeeksLine('en', 1)]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('ignores a retry while one runs: one read per click (AC-4)', async () => {
    handler = () => status(500);
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    handler = () => held().promise;

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    act(() => result.current.retry());
    act(() => result.current.retry());

    await settle();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('stays failed and stops retrying when the retry fails again (AC-4)', async () => {
    handler = () => status(500);
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));

    act(() => result.current.retry());

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isRetrying).toBe(false));
    expect(result.current.state).toBe('failed');
  });
});

describe('useGoalImpact session end (AC-4)', () => {
  beforeEach(() => {
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { pathname: '/en/goals/g-1', search: '', replace },
    });
    replace.mockReset();
  });

  it.each(['session_expired', 'session_invalid', 'session_missing'])(
    'replaces the page once and stays loading, never failed or ready, for a %s (AC-4)',
    async (code) => {
      handler = () => status(401, { code });
      const { result, seen } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));

      expect(replace).toHaveBeenCalledWith(
        '/api/session/clear?locale=en&returnTo=%2Fen%2Fgoals%2Fg-1',
      );
      await settle();
      expect(result.current.state).toBe('loading');
      expect(seen).toEqual(new Set(['loading']));
      expect(fetchMock).toHaveBeenCalledTimes(1);
    },
  );

  it('is failed for a 401 with another code and does not leave (AC-4)', async () => {
    handler = () => status(401, { code: 'other' });
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('failed'));
    expect(replace).not.toHaveBeenCalled();
  });
});
