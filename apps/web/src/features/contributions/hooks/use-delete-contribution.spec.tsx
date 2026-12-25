import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { Activity, type MouseEvent, type ReactNode } from 'react';
import { getDashboardSaves } from '@/lib/utils/dashboard-save-store';
import { bff } from '@/test/contribution-form-harness';
import { editRow } from '@/test/edit-contribution-harness';
import { TestProviders } from '@/test/render-with-i18n';
import { DeleteContributionContext } from '../components/delete-contribution-context';
import { useDeleteContribution } from './use-delete-contribution';
import { useDeleteContributionState } from './use-delete-contribution-state';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

describe('useDeleteContribution (US-04-08-web AC-1, pattern 05)', () => {
  it('returns the value of the Provider above it and throws without one', () => {
    const value = { open: vi.fn() };
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const { result } = renderHook(() => useDeleteContribution(), {
      wrapper: ({ children }) => (
        <DeleteContributionContext value={value}>{children}</DeleteContributionContext>
      ),
    });

    expect(result.current).toBe(value);
    expect(() => renderHook(() => useDeleteContribution())).toThrow(/DeleteContribution/);
  });
});

describe('the save signal of the Delete owner (US-07-08-web AC-1, AC-2)', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  /** The owner with a row's dialog open, on a page Activity can hide. */
  function renderOwner() {
    const client = new QueryClient();
    let mode: 'visible' | 'hidden' = 'visible';
    const view = renderHook(() => useDeleteContributionState(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <TestProviders>
          <QueryClientProvider client={client}>
            <Activity mode={mode}>{children}</Activity>
          </QueryClientProvider>
        </TestProviders>
      ),
    });
    const opener = document.createElement('button');
    act(() =>
      view.result.current.value.open(editRow(1), {
        currentTarget: opener,
      } as unknown as MouseEvent<HTMLElement>),
    );
    return {
      ...view,
      hide: () => {
        mode = 'hidden';
        view.rerender();
      },
    };
  }

  it.each([
    ['a deleted entry', 1, () => bff(204)],
    ['a refusal', 0, () => bff(409, { code: 'goal_completed' })],
    ['a failure', 0, () => bff(500, { code: 'unexpected' })],
  ])('raises it for %s %i times', async (_name, raised, answer) => {
    fetchMock.mockResolvedValue(answer());
    const owner = renderOwner();
    const before = getDashboardSaves();

    await act(() => owner.result.current.confirm());

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(getDashboardSaves() - before).toBe(raised);
  });

  it('raises it once when the delete settles after Activity hid the page', async () => {
    let finish: (response: Response) => void = () => {};
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)));
    const owner = renderOwner();
    const before = getDashboardSaves();
    let confirmed: Promise<void> = Promise.resolve();
    await act(async () => {
      confirmed = owner.result.current.confirm();
    });

    owner.hide();
    await act(async () => {
      finish(bff(204));
      await confirmed;
    });

    expect(getDashboardSaves() - before).toBe(1);
  });
});
