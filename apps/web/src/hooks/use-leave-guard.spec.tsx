import { renderHook } from '@testing-library/react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useLeaveGuard } from './use-leave-guard';

describe('useLeaveGuard', () => {
  it('returns the guard of the Provider above it (AC-1)', () => {
    const guard = fakeLeaveGuard();

    const { result } = renderHook(() => useLeaveGuard(), { wrapper: guardWrapper(guard) });

    expect(result.current).toBe(guard);
  });

  it('throws a named error without a LeaveGuardProvider (AC-1)', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useLeaveGuard())).toThrow(
      'useLeaveGuard needs a LeaveGuardProvider above it',
    );
    vi.restoreAllMocks();
  });
});
