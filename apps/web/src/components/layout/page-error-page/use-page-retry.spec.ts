import { act, renderHook } from '@testing-library/react';
import { startTransition } from 'react';
import { usePageRetry } from './use-page-retry';

const neverSettles = () =>
  vi.fn(() => {
    startTransition(async () => {
      await new Promise<never>(() => {});
    });
  });
const settles = () =>
  vi.fn(() => {
    startTransition(async () => {
      await Promise.resolve();
    });
  });

describe('usePageRetry', () => {
  it('is idle before a call (AC-2)', () => {
    const { result } = renderHook(() => usePageRetry(vi.fn()));

    expect(result.current.isPending).toBe(false);
  });

  it('is idle again once the retry settles and the next call goes through (AC-2)', async () => {
    const retry = settles();
    const { result } = renderHook(() => usePageRetry(retry));

    await act(async () => result.current.handleRetry());
    expect(result.current.isPending).toBe(false);

    await act(async () => result.current.handleRetry());
    expect(retry).toHaveBeenCalledTimes(2);
  });

  it('is pending after a call and ignores a second call meanwhile (AC-2)', async () => {
    const retry = neverSettles();
    const { result } = renderHook(() => usePageRetry(retry));

    await act(async () => result.current.handleRetry());
    expect(result.current.isPending).toBe(true);

    await act(async () => result.current.handleRetry());
    expect(retry).toHaveBeenCalledOnce();
  });
});
