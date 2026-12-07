import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { TestProviders } from '@/test/render-with-i18n';
import { useProjectList } from './use-project-list';
import { useProjectListCreateVisibility } from './use-project-list-create-visibility';

const state = vi.hoisted(() => ({ params: new URLSearchParams() }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => state.params,
  usePathname: () => '/en/projects',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
type Handler = (url: URL) => Response | Promise<Response>;
let handler: Handler;

const rows = (count: number) =>
  new Response(
    JSON.stringify({
      items: Array.from({ length: count }, (_, i) => ({
        id: `p-${i}`,
        name: `Project ${i}`,
        priority: 'P2',
        status: 'active',
        goalCount: 0,
      })),
      nextCursor: null,
    }),
    { status: 200 },
  );
const failure = (code: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status: code });
function deferred() {
  let resolve!: (response: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const statusOf = (url: URL) => url.searchParams.get('status');
const setStatus = (value: string | null) => {
  state.params = new URLSearchParams(value === null ? '' : `status=${value}`);
};

let client: QueryClient;
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders>{children}</TestProviders>
    </QueryClientProvider>
  );
}

/** The list (which fetches) and the header observer (which does not), as the layout mounts them. */
function setup() {
  const seen = { visible: [] as boolean[] };
  const hook = renderHook(
    () => {
      const list = useProjectList();
      const visible = useProjectListCreateVisibility();
      seen.visible.push(visible);
      return { list, visible };
    },
    { wrapper: Wrapper },
  );
  return { ...hook, seen };
}

const original = window.location;
const replace = vi.fn();

beforeEach(() => {
  state.params = new URLSearchParams();
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  handler = () => rows(2);
  fetchMock
    .mockReset()
    .mockImplementation(async (input) => handler(new URL(String(input), 'http://x')));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useProjectListCreateVisibility (AC-5)', () => {
  it('is false on the very first load and fetches nothing itself (AC-5)', () => {
    const { result } = renderHook(() => useProjectListCreateVisibility(), { wrapper: Wrapper });

    expect(result.current).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('stays false until the first page arrives, then is true for rows (AC-5)', async () => {
    const first = deferred();
    handler = () => first.promise;
    const { result } = setup();

    expect(result.current.visible).toBe(false);
    await act(async () => first.resolve(rows(2)));

    await waitFor(() => expect(result.current.visible).toBe(true));
  });

  it.each(['active', 'all'])(
    'is false when the own loaded first page of %s is empty (AC-5)',
    async (value) => {
      setStatus(value);
      handler = () => rows(0);
      const { result } = setup();

      await waitFor(() => expect(result.current.list.view).toBe('none'));
      expect(result.current.visible).toBe(false);
    },
  );

  it('is true for an empty Archived view (AC-5)', async () => {
    setStatus('archived');
    handler = () => rows(0);
    const { result } = setup();

    await waitFor(() => expect(result.current.list.view).toBe('none'));
    expect(result.current.visible).toBe(true);
  });

  it('is true for the first-rows error (AC-5)', async () => {
    handler = () => failure(500, { code: 'unexpected' });
    const { result } = setup();

    await waitFor(() => expect(result.current.list.view).toBe('error'));
    expect(result.current.visible).toBe(true);
  });

  it('stays true during a status change over rows, then follows the new status own page (AC-5)', async () => {
    const fresh = deferred();
    handler = (url) => (statusOf(url) === 'all' ? fresh.promise : rows(2));
    const { result, rerender, seen } = setup();
    await waitFor(() => expect(result.current.visible).toBe(true));
    seen.visible.length = 0;

    setStatus('all');
    rerender();

    await waitFor(() => expect(result.current.list.isDimmed).toBe(true));
    expect(result.current.visible).toBe(true);
    await act(async () => fresh.resolve(rows(0)));
    await waitFor(() => expect(result.current.visible).toBe(false));
    expect(seen.visible.slice(0, -1).every(Boolean)).toBe(true);
  });

  it.each([
    ['active', 'archived'],
    ['all', 'active'],
  ])(
    'stays true while %s (empty) is replaced by %s, never judging emptiness from the kept data (AC-5)',
    async (from, to) => {
      setStatus(from);
      const fresh = deferred();
      handler = (url) => (statusOf(url) === to ? fresh.promise : rows(0));
      const { result, rerender, seen } = setup();
      await waitFor(() => expect(result.current.visible).toBe(false));
      seen.visible.length = 0;

      setStatus(to);
      rerender();

      await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
      expect(result.current.visible).toBe(true);
      await act(async () => fresh.resolve(rows(0)));
      await waitFor(() => expect(result.current.list.view).toBe('none'));
      expect(result.current.visible).toBe(to === 'archived');
      expect(seen.visible[0]).toBe(true);
    },
  );

  it('is true when Archived empty gives way to an Active page that is empty too, only after Active own page loads (AC-5)', async () => {
    setStatus('archived');
    const fresh = deferred();
    handler = (url) => (statusOf(url) === 'active' ? fresh.promise : rows(0));
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.visible).toBe(true));

    setStatus('active');
    rerender();

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(result.current.visible).toBe(true);
    await act(async () => fresh.resolve(rows(0)));
    await waitFor(() => expect(result.current.visible).toBe(false));
  });

  it('is true again when the URL goes back to a cached empty Archived view (AC-5)', async () => {
    setStatus('active');
    handler = (url) => (statusOf(url) === 'archived' ? rows(0) : rows(2));
    const { result, rerender } = setup();
    await waitFor(() => expect(result.current.visible).toBe(true));
    setStatus('archived');
    rerender();
    await waitFor(() => expect(result.current.list.view).toBe('none'));

    expect(result.current.visible).toBe(true);
  });

  describe('session end', () => {
    beforeEach(() => {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: { pathname: '/en/projects', search: '', replace },
      });
      replace.mockReset();
    });

    it('is false after a session_expired first page (AC-5)', async () => {
      handler = () => failure(401, { code: 'session_expired' });
      const { result } = setup();

      await waitFor(() => expect(replace).toHaveBeenCalledTimes(1));
      expect(result.current.visible).toBe(false);
    });

    it('is false after a session_expired refetch over shown rows (AC-5)', async () => {
      const { result } = setup();
      await waitFor(() => expect(result.current.visible).toBe(true));
      handler = () => failure(401, { code: 'session_expired' });

      await act(async () => {
        void client.invalidateQueries({ queryKey: ['projects', 'list'] });
      });

      await waitFor(() => expect(result.current.visible).toBe(false));
    });

    it('redirects once for a session_expired invalidation refetch with both observers mounted (AC-4, F10)', async () => {
      const { result } = setup();
      await waitFor(() => expect(result.current.visible).toBe(true));
      handler = () => failure(401, { code: 'session_expired' });

      await act(async () => {
        void client.invalidateQueries({ queryKey: ['projects', 'list'] });
      });

      await waitFor(() => expect(replace).toHaveBeenCalled());
      await act(() => new Promise((done) => setTimeout(done, 30)));
      expect(replace).toHaveBeenCalledTimes(1);
    });
  });
});
