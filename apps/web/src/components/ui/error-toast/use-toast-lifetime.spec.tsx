import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { ToastPauseContext } from '@/components/ui/toast-pause-context';
import { TOAST_LIFETIME_MS, useToastLifetime } from './use-toast-lifetime';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

// The provider value follows the props, so a rerender with `isPaused` pauses the countdown.
function renderLifetime(onExpire: () => void, isPaused = false) {
  let paused = isPaused;
  const Provider = ({ children }: { children: ReactNode }) => (
    <ToastPauseContext value={paused}>{children}</ToastPauseContext>
  );
  const hook = renderHook(({ expire }: { expire: () => void }) => useToastLifetime(expire), {
    initialProps: { expire: onExpire },
    wrapper: Provider,
  });
  return {
    ...hook,
    setPaused(next: boolean, expire = onExpire) {
      paused = next;
      hook.rerender({ expire });
    },
  };
}

describe('useToastLifetime (AC-1, AC-2)', () => {
  it('lasts 10 000 ms', () => {
    expect(TOAST_LIFETIME_MS).toBe(10_000);
  });

  it('calls onExpire once at 10 000 ms and not at 9 999 ms (AC-1)', async () => {
    const onExpire = vi.fn();
    renderLifetime(onExpire);

    await tick(9_999);
    expect(onExpire).not.toHaveBeenCalled();
    await tick(1);
    expect(onExpire).toHaveBeenCalledTimes(1);
    await tick(60_000);
    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('calls nothing after unmount (AC-1)', async () => {
    const onExpire = vi.fn();
    const hook = renderLifetime(onExpire);
    await tick(5_000);

    hook.unmount();
    await tick(20_000);

    expect(onExpire).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps the time left when onExpire changes identity (AC-1)', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const hook = renderLifetime(first);
    await tick(4_000);

    hook.setPaused(false, second);
    await tick(5_999);
    expect(second).not.toHaveBeenCalled();
    await tick(1);

    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('starts paused without counting, then runs the full 10 s (AC-2)', async () => {
    const onExpire = vi.fn();
    const hook = renderLifetime(onExpire, true);

    await tick(60_000);
    expect(onExpire).not.toHaveBeenCalled();
    hook.setPaused(false);
    await tick(9_999);
    expect(onExpire).not.toHaveBeenCalled();
    await tick(1);

    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('pauses and continues with the time left, without a restart (AC-2, C2)', async () => {
    const onExpire = vi.fn();
    const hook = renderLifetime(onExpire);
    await tick(4_000);

    hook.setPaused(true);
    await tick(30_000);
    expect(onExpire).not.toHaveBeenCalled();
    hook.setPaused(false);
    await tick(5_999);
    expect(onExpire).not.toHaveBeenCalled();
    await tick(1);

    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('adds up several pauses (AC-2)', async () => {
    const onExpire = vi.fn();
    const hook = renderLifetime(onExpire);
    await tick(3_000);
    hook.setPaused(true);
    await tick(5_000);
    hook.setPaused(false);
    await tick(3_000);
    hook.setPaused(true);
    await tick(5_000);
    hook.setPaused(false);
    await tick(3_999);
    expect(onExpire).not.toHaveBeenCalled();
    await tick(1);

    expect(onExpire).toHaveBeenCalledTimes(1);
  });

  it('throws without a Toaster above it (AC-2)', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useToastLifetime(vi.fn()))).toThrow();

    error.mockRestore();
  });
});
