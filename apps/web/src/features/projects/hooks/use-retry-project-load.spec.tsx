import { act, renderHook } from '@testing-library/react';
import { useRetryProjectLoad } from './use-retry-project-load';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

beforeEach(() => refresh.mockReset());

describe('useRetryProjectLoad', () => {
  it('is idle before a retry (AC-4)', () => {
    const { result } = renderHook(() => useRetryProjectLoad());

    expect(result.current.isPending).toBe(false);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes the route once per retry, without a full reload (AC-4)', async () => {
    const { result } = renderHook(() => useRetryProjectLoad());

    await act(async () => result.current.retry());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(result.current.isPending).toBe(false);
  });
});
