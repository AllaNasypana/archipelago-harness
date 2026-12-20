import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { IMPACT_WEEKS } from '@/test/fixtures/goal-impact';
import { projectGoalsLine, projectWeeksLine } from '@/test/fixtures/project-archive-impact';
import { TestProviders } from '@/test/render-with-i18n';
import { useProjectArchiveImpact } from './use-project-archive-impact';

vi.mock('next/navigation', () => ({
  usePathname: () => '/en/projects/p-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}));

const fetchMock = vi.fn<typeof fetch>();
let answer: () => Response | Promise<Response>;
let client: QueryClient;

const ok = (goalCount: number, count: number) =>
  new Response(JSON.stringify({ goalCount, weeks: IMPACT_WEEKS.slice(0, count) }), { status: 200 });

type Args = { projectId: string; isOpen: boolean };
function setup(args: Partial<Args> = {}, locale: 'en' | 'uk' = 'en') {
  return renderHook((props: Args) => useProjectArchiveImpact(props), {
    initialProps: { projectId: 'p-1', isOpen: true, ...args },
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>
        <TestProviders locale={locale}>{children}</TestProviders>
      </QueryClientProvider>
    ),
  });
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  answer = () => ok(0, 0);
  fetchMock.mockReset().mockImplementation(async () => answer());
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useProjectArchiveImpact (US-06-22-web AC-1, AC-3, AC-4)', () => {
  it('starts loading with no lines, then is ready with both lines (AC-1, AC-3)', async () => {
    answer = () => ok(3, 2);
    const { result } = setup();

    expect(result.current.state).toBe('loading');
    expect(result.current.goalsLine).toBeNull();
    expect(result.current.weeksLine).toBeNull();
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.goalsLine).toBe(projectGoalsLine('en', 3));
    expect(result.current.weeksLine).toBe(projectWeeksLine('en', 2));
    expect(new URL((fetchMock.mock.calls[0] as [string])[0], 'http://x').pathname).toBe(
      '/api/focus/impact/project-archive/p-1',
    );
  });

  it('words the lines in the active locale (AC-1)', async () => {
    answer = () => ok(5, 5);
    const { result } = setup({}, 'uk');

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.goalsLine).toBe(projectGoalsLine('uk', 5));
    expect(result.current.weeksLine).toBe(projectWeeksLine('uk', 5));
  });

  it('is ready with no line when the Project has no Goal and no Week (AC-1)', async () => {
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.goalsLine).toBeNull();
    expect(result.current.weeksLine).toBeNull();
  });

  it('reads nothing while closed (AC-3)', async () => {
    const { result } = setup({ isOpen: false });

    await act(() => new Promise((done) => setTimeout(done, 50)));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.state).toBe('loading');
  });

  it('is failed with no line for a 500, then ready after retry (AC-4)', async () => {
    answer = () => new Response(null, { status: 500 });
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    expect(result.current.goalsLine).toBeNull();
    expect(result.current.weeksLine).toBeNull();
    answer = () => ok(1, 1);

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.goalsLine).toBe(projectGoalsLine('en', 1));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('keeps the Project id in the query key, so another Project loads again (AC-3)', async () => {
    const { result, rerender } = setup({ projectId: 'p-1' });
    await waitFor(() => expect(result.current.state).toBe('ready'));
    answer = () => new Promise(() => {});

    rerender({ projectId: 'p-2', isOpen: true });

    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(([url]) => String(url).endsWith('/project-archive/p-2')),
      ).toBe(true),
    );
    expect(result.current.state).toBe('loading');
  });
});
