import { act, renderHook } from '@testing-library/react';
import { useRetryLoad } from './use-retry-load';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockReset());

describe('useRetryLoad', () => {
  it('is idle before a retry (AC-4)', () => {
    const { result } = renderHook(() => useRetryLoad());

    expect(result.current.isPending).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes the route once per retry, without a full reload (AC-4)', async () => {
    const { result } = renderHook(() => useRetryLoad());

    await act(async () => result.current.retry());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result.current.isPending).toBe(false);
  });
});
