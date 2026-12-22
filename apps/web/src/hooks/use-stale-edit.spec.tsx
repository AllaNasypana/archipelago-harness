import { act, renderHook, waitFor } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useStaleEdit } from './use-stale-edit';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { showErrorToast } from '@/components/ui/error-toast';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh, replace: vi.fn() }) }));

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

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
  vi.mocked(showErrorToast).mockReset();
});

describe('useStaleEdit (AC-4)', () => {
  it('starts with no conflict and no refresh in flight', () => {
    const { result } = renderHook(() => useStaleEdit(), { wrapper });

    expect(result.current.isStale).toBe(false);
    expect(result.current.isRefreshing).toBe(false);
  });

  it('onStale raises the flag and re-reads the page once', () => {
    const { result } = renderHook(() => useStaleEdit(), { wrapper });

    act(() => result.current.onStale());

    expect(result.current.isStale).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('is refreshing until the re-read ends (AC-4)', async () => {
    let finish: () => void = () => {};
    refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    const { result } = renderHook(() => useStaleEdit(), { wrapper });

    act(() => result.current.onStale());
    expect(result.current.isRefreshing).toBe(true);

    await act(async () => finish());
    expect(result.current.isRefreshing).toBe(false);
  });

  it('the next submit start clears the flag', () => {
    const { result } = renderHook(() => useStaleEdit(), { wrapper });
    act(() => result.current.onStale());

    act(() => result.current.onSubmitStart());

    expect(result.current.isStale).toBe(false);
  });

  it('clears the flag when the page is hidden, and does not refresh again (AC-1)', () => {
    const hook = renderHook(() => useStaleEdit(), { wrapper });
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

describe('useStaleEdit with a custom re-read (US-04-13-web AC-2)', () => {
  const custom = (reread: () => Promise<boolean>, onUnchanged = vi.fn()) => ({
    reread,
    onUnchanged,
  });

  it('runs the custom re-read instead of router.refresh, once (AC-2)', async () => {
    const reread = vi.fn(() => Promise.resolve(true));
    const { result } = renderHook(() => useStaleEdit(4, custom(reread)), { wrapper });

    await act(async () => result.current.onStale());

    expect(reread).toHaveBeenCalledTimes(1);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('is refreshing until the custom re-read ends (AC-2)', async () => {
    let finish: (found: boolean) => void = () => {};
    const reread = () => new Promise<boolean>((resolve) => (finish = resolve));
    const { result } = renderHook(() => useStaleEdit(4, custom(reread)), { wrapper });

    act(() => result.current.onStale());
    expect(result.current.isStale).toBe(true);
    expect(result.current.isRefreshing).toBe(true);

    await act(async () => finish(true));
    expect(result.current.isRefreshing).toBe(false);
  });

  it('keeps the flag and shows no toast and no unchanged callback when the re-read brought a new state (AC-2)', async () => {
    const onUnchanged = vi.fn();
    const { result } = renderHook(
      () =>
        useStaleEdit(
          4,
          custom(() => Promise.resolve(true), onUnchanged),
        ),
      { wrapper },
    );

    await act(async () => result.current.onStale());

    expect(result.current.isStale).toBe(true);
    expect(onUnchanged).not.toHaveBeenCalled();
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('clears the flag and hands "same version" to the caller, with no toast, when the re-read found nothing new (AC-2)', async () => {
    const onUnchanged = vi.fn();
    const { result } = renderHook(
      () =>
        useStaleEdit(
          4,
          custom(() => Promise.resolve(false), onUnchanged),
        ),
      { wrapper },
    );

    await act(async () => result.current.onStale());

    await waitFor(() => expect(onUnchanged).toHaveBeenCalledTimes(1));
    expect(result.current.isStale).toBe(false);
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(refresh).not.toHaveBeenCalled();
  });

  it('without a custom re-read, the same version after the refresh still toasts errors.unexpected (AC-2, Edit Goal / Edit Project unchanged)', async () => {
    const { result } = renderHook(() => useStaleEdit(4), { wrapper });

    await act(async () => result.current.onStale());

    await waitFor(() => expect(showErrorToast).toHaveBeenCalledTimes(1));
    expect(result.current.isStale).toBe(false);
  });
});

describe('useStaleEdit with a baseline (US-06-07-web AC-5)', () => {
  /** A re-read that stays pending until `finish`, as a slow `router.refresh()`. */
  function slowRefresh() {
    let finish: () => void = () => {};
    refresh.mockReturnValue(new Promise<void>((resolve) => (finish = resolve)));
    return () => act(async () => finish());
  }
  const renderAt = (live: number) =>
    renderHook(({ version }: { version: number }) => useStaleEdit(version), {
      wrapper,
      initialProps: { version: live },
    });

  it('keeps the flag and shows no toast when the re-read ends on a version other than the baseline (AC-5)', async () => {
    const finish = slowRefresh();
    const { result } = renderAt(3);

    act(() => result.current.onStale(2));
    await finish();

    await waitFor(() => expect(result.current.isRefreshing).toBe(false));
    expect(result.current.isStale).toBe(true);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('clears the flag and toasts when the re-read ends on the baseline version (AC-5)', async () => {
    const finish = slowRefresh();
    const { result, rerender } = renderAt(3);
    act(() => result.current.onStale(2));

    rerender({ version: 2 });
    await finish();

    await waitFor(() => expect(showErrorToast).toHaveBeenCalledTimes(1));
    expect(result.current.isStale).toBe(false);
  });

  it('drops the pending toast check when the next submit starts mid-re-read (AC-5)', async () => {
    const finish = slowRefresh();
    const { result } = renderAt(2);
    act(() => result.current.onStale());

    act(() => result.current.onSubmitStart());
    await finish();

    await waitFor(() => expect(result.current.isRefreshing).toBe(false));
    expect(result.current.isStale).toBe(false);
    expect(showErrorToast).not.toHaveBeenCalled();
  });
});
