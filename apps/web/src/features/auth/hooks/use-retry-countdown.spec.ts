import { act, renderHook } from '@testing-library/react';
import { useRetryCountdown } from './use-retry-countdown';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

describe('useRetryCountdown', () => {
  it('starts at 0 remaining (AC-4)', () => {
    const { result } = renderHook(() => useRetryCountdown());

    expect(result.current.remaining).toBe(0);
  });

  it('counts 3, 2, 1, 0 on each one-second tick after start(3) (AC-4)', () => {
    const { result } = renderHook(() => useRetryCountdown());

    act(() => result.current.start(3));
    expect(result.current.remaining).toBe(3);
    for (const expected of [2, 1, 0]) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
      expect(result.current.remaining).toBe(expected);
    }
  });

  it('stops its interval at 0 (AC-4)', () => {
    const { result } = renderHook(() => useRetryCountdown());

    act(() => result.current.start(2));
    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(result.current.remaining).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears the interval on unmount mid-wait (AC-4)', () => {
    const { result, unmount } = renderHook(() => useRetryCountdown());
    act(() => result.current.start(10));
    expect(vi.getTimerCount()).toBeGreaterThan(0);

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('computes the value from the deadline when the clock jumps without a tick (AC-4)', () => {
    const { result } = renderHook(() => useRetryCountdown());
    act(() => result.current.start(30));

    act(() => {
      vi.setSystemTime(Date.now() + 20_000);
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.remaining).toBeLessThanOrEqual(9);
    expect(result.current.remaining).toBeGreaterThanOrEqual(8);
  });
});
