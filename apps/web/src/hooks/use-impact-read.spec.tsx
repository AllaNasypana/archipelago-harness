import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { usePageReread } from '@/components/layout/page-reread-listener/use-page-reread';
import { QUERY_DEFAULTS } from '@/providers/query-provider';
import { goOffline, goOnline, resetOnline } from '@/test/offline';
import { TestProviders } from '@/test/render-with-i18n';
import type { ImpactReadOutcome } from '@/types/impact-read';
import { useImpactRead } from './use-impact-read';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  usePathname: () => '/en/projects/p-1',
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh }),
}));
// Setup only: the revision poll answers nothing.
vi.mock('@/components/layout/page-reread-listener/get-revision', () => ({
  getRevision: vi.fn(() => new Promise(() => {})),
}));

type Impact = { n: number };
type Outcome = ImpactReadOutcome<Impact>;
const KEY = ['impact-read-test', 'p-1'] as const;
const read = vi.fn<(redirectIfEnded: (body: unknown) => boolean) => Promise<Outcome>>();
let answer: () => Promise<Outcome>;
let client: QueryClient;

const impact = (n = 1): Promise<Outcome> => Promise.resolve({ kind: 'impact', impact: { n } });
const failed = (): Promise<Outcome> => Promise.resolve({ kind: 'failed' });
const held = () => {
  let resolve!: (outcome: Outcome) => void;
  const promise = new Promise<Outcome>((done) => (resolve = done));
  return { promise, resolve };
};
const settle = () => act(() => new Promise((done) => setTimeout(done, 50)));

function Listener() {
  usePageReread();
  return null;
}
function Wrapper({ children }: { children: ReactNode }) {
  return (
    <QueryClientProvider client={client}>
      <TestProviders>
        <Listener />
        {children}
      </TestProviders>
    </QueryClientProvider>
  );
}

function setup(isOpen = true) {
  const seen = new Set<string>();
  const hook = renderHook(
    (props: { isOpen: boolean }) => {
      const result = useImpactRead<Impact>({ queryKey: KEY, read, isOpen: props.isOpen });
      seen.add(result.state);
      return result;
    },
    { initialProps: { isOpen }, wrapper: Wrapper },
  );
  return { ...hook, seen };
}

/** The hook with the two buttons whose focus it manages. */
function Host() {
  const { state, retry, retryRef, cancelRef } = useImpactRead<Impact>({
    queryKey: KEY,
    read,
    isOpen: true,
  });
  return (
    <div>
      <input aria-label="elsewhere" />
      <p>{state}</p>
      {state === 'failed' ? (
        <button ref={retryRef} onClick={retry}>
          Try again
        </button>
      ) : null}
      <button ref={cancelRef}>Cancel</button>
    </div>
  );
}
function renderHost() {
  render(<Host />, { wrapper: Wrapper });
  return userEvent.setup();
}

beforeEach(() => {
  client = new QueryClient({ defaultOptions: QUERY_DEFAULTS });
  answer = impact;
  read.mockReset().mockImplementation(() => answer());
  refresh.mockReset();
});
afterEach(resetOnline);

describe('useImpactRead states (US-06-22-web AC-3, AC-4)', () => {
  it('starts loading with no impact, then is ready with the impact, after one read (AC-3)', async () => {
    answer = () => impact(3);
    const { result } = setup();

    expect(result.current.state).toBe('loading');
    expect(result.current.impact).toBeNull();
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.impact).toEqual({ n: 3 });
    expect(result.current.isRetrying).toBe(false);
    expect(read).toHaveBeenCalledTimes(1);
    expect(read).toHaveBeenCalledWith(expect.any(Function));
  });

  it('is failed with no impact for a failed read, with no retry of its own (AC-4)', async () => {
    answer = failed;
    const { result } = setup();

    await waitFor(() => expect(result.current.state).toBe('failed'));
    expect(result.current.impact).toBeNull();
    await settle();
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('stays loading, never failed or ready, for a session_ended read (AC-4)', async () => {
    answer = () => Promise.resolve({ kind: 'session_ended' });
    const { result, seen } = setup();

    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));
    await settle();

    expect(result.current.state).toBe('loading');
    expect(seen).toEqual(new Set(['loading']));
  });

  it('reads nothing while closed and reads when it opens (AC-3)', async () => {
    const { result, rerender } = setup(false);
    await settle();
    expect(read).not.toHaveBeenCalled();
    expect(result.current.state).toBe('loading');

    rerender({ isOpen: true });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('reads again on every opening and shows no earlier answer meanwhile (AC-3)', async () => {
    const { result, rerender, seen } = setup();
    await waitFor(() => expect(result.current.state).toBe('ready'));
    rerender({ isOpen: false });
    const next = held();
    answer = () => next.promise;
    seen.clear();

    rerender({ isOpen: true });

    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    expect(seen).toEqual(new Set(['loading']));
    await act(async () => next.resolve({ kind: 'impact', impact: { n: 9 } }));
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.impact).toEqual({ n: 9 });
  });

  it('marks its query as one the page re-read leaves alone (AC-7)', async () => {
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('ready'));

    expect(client.getQueryCache().find({ queryKey: KEY })?.meta).toEqual({ pageReread: false });
  });
});

describe('useImpactRead retry (AC-4)', () => {
  it('stays failed and retrying meanwhile, then is ready (AC-4)', async () => {
    answer = failed;
    const { result, seen } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    const next = held();
    answer = () => next.promise;
    seen.clear();

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    expect(result.current.state).toBe('failed');
    expect(seen).toEqual(new Set(['failed']));
    await act(async () => next.resolve({ kind: 'impact', impact: { n: 2 } }));
    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.isRetrying).toBe(false);
    expect(result.current.impact).toEqual({ n: 2 });
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('ignores a retry while one runs: one read per click (AC-4)', async () => {
    answer = failed;
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    answer = () => held().promise;

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.isRetrying).toBe(true));
    act(() => result.current.retry());
    act(() => result.current.retry());

    await settle();
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('stays failed and stops retrying when the retry fails again (AC-4)', async () => {
    answer = failed;
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));

    act(() => result.current.retry());

    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(result.current.isRetrying).toBe(false));
    expect(result.current.state).toBe('failed');
  });
});

describe('useImpactRead focus after Try again (AC-4)', () => {
  it('moves the focus from Try again to Cancel when the retry succeeds (AC-4)', async () => {
    answer = failed;
    const user = renderHost();
    const retry = await screen.findByRole('button', { name: 'Try again' });
    answer = impact;
    await user.click(retry);
    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus());
    expect(screen.getByText('ready')).toBeInTheDocument();
  });

  it('keeps the focus on Try again when the retry fails again (AC-4)', async () => {
    answer = failed;
    const user = renderHost();
    await user.click(await screen.findByRole('button', { name: 'Try again' }));

    await waitFor(() => expect(read).toHaveBeenCalledTimes(2));
    await settle();

    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus();
  });

  it('leaves the focus where the user moved it when the retry succeeds (AC-4)', async () => {
    answer = failed;
    const user = renderHost();
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    const next = held();
    answer = () => next.promise;
    await user.click(await screen.findByRole('button', { name: 'Try again' }));
    await user.click(screen.getByLabelText('elsewhere'));
    await act(async () => next.resolve({ kind: 'impact', impact: { n: 1 } }));

    await waitFor(() => expect(screen.getByText('ready')).toBeInTheDocument());
    expect(screen.getByLabelText('elsewhere')).toHaveFocus();
  });

  it('does not move the focus to Cancel when the first read ends (AC-3)', async () => {
    const next = held();
    answer = () => next.promise;
    renderHost();
    screen.getByRole('button', { name: 'Cancel' }).focus();
    await act(async () => next.resolve({ kind: 'impact', impact: { n: 1 } }));

    await waitFor(() => expect(screen.getByText('ready')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus();
    expect(read).toHaveBeenCalledTimes(1);
  });
});

describe('useImpactRead and the page re-read (US-06-22-web AC-7)', () => {
  const triggers = {
    focus: () => window.dispatchEvent(new Event('focus')),
    online: () => window.dispatchEvent(new Event('online')),
    'pageshow (persisted)': () =>
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true })),
    'visibilitychange (visible)': () => document.dispatchEvent(new Event('visibilitychange')),
  } as const;

  async function fireAll() {
    for (const fire of Object.values(triggers)) {
      act(fire);
      await settle();
    }
    act(goOffline);
    act(goOnline);
    await settle();
  }

  it.each([
    ['ready', impact, 'ready'],
    ['failed', failed, 'failed'],
  ] as const)(
    'reads once in all and keeps the state when the page re-reads while %s (AC-7)',
    async (_name, first, expected) => {
      answer = first;
      const { result } = setup();
      await waitFor(() => expect(result.current.state).toBe(expected));

      await fireAll();

      expect(read).toHaveBeenCalledTimes(1);
      expect(result.current.state).toBe(expected);
    },
  );

  it('keeps the read in flight and ends ready after one read in all when the page re-reads while loading (AC-7)', async () => {
    const next = held();
    answer = () => next.promise;
    const { result } = setup();
    await waitFor(() => expect(read).toHaveBeenCalledTimes(1));

    await fireAll();
    expect(result.current.state).toBe('loading');
    await act(async () => next.resolve({ kind: 'impact', impact: { n: 1 } }));

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(read).toHaveBeenCalledTimes(1);
  });

  it('still reads on Try again after the page re-read (AC-7)', async () => {
    answer = failed;
    const { result } = setup();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    await fireAll();
    answer = impact;

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(read).toHaveBeenCalledTimes(2);
  });
});
