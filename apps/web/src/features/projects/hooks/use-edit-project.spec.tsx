import { act, renderHook } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useEditProject } from './use-edit-project';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, replace: vi.fn() }) }));

let mode: 'visible' | 'hidden' = 'visible';
const wrapper = ({ children }: { children: ReactNode }) => (
  <I18nProvider locale="en" messages={getMessages('en')}>
    <LeaveGuardProvider>
      <Activity mode={mode}>{children}</Activity>
    </LeaveGuardProvider>
  </I18nProvider>
);

beforeEach(() => {
  mode = 'visible';
  refresh.mockReset();
});

describe('useEditProject (AC-4)', () => {
  it('starts with no conflict and no refresh in flight', () => {
    const { result } = renderHook(() => useEditProject(), { wrapper });

    expect(result.current.isStale).toBe(false);
    expect(result.current.isRefreshing).toBe(false);
  });

  it('onStale raises the flag and re-reads the page once', () => {
    const { result } = renderHook(() => useEditProject(), { wrapper });

    act(() => result.current.onStale());

    expect(result.current.isStale).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('is refreshing until the re-read ends (AC-4)', async () => {
    let finish: () => void = () => {};
    refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useEditProject(), { wrapper });

    act(() => result.current.onStale());
    expect(result.current.isRefreshing).toBe(true);

    await act(async () => finish());
    expect(result.current.isRefreshing).toBe(false);
  });

  it('the next submit start clears the flag', () => {
    const { result } = renderHook(() => useEditProject(), { wrapper });
    act(() => result.current.onStale());

    act(() => result.current.onSubmitStart());

    expect(result.current.isStale).toBe(false);
  });

  it('clears the flag when the page is hidden, and does not refresh again (AC-1)', () => {
    const hook = renderHook(() => useEditProject(), { wrapper });
    act(() => hook.result.current.onStale());
    refresh.mockClear();

    mode = 'hidden';
    hook.rerender();
    mode = 'visible';
    hook.rerender();

    expect(hook.result.current.isStale).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });
});
