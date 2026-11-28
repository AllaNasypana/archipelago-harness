import { renderHook } from '@testing-library/react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useGuardedNavigate } from './use-guarded-navigate';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockReset());

function renderNavigate(isArmed: boolean) {
  const guard = fakeLeaveGuard({ isArmed: vi.fn(() => isArmed) });
  const { result } = renderHook(() => useGuardedNavigate('/en/projects'), {
    wrapper: guardWrapper(guard),
  });
  return { guard, navigate: result.current };
}

describe('useGuardedNavigate', () => {
  it('does nothing while the guard is not armed: the link navigates by itself (AC-1)', () => {
    const { guard, navigate } = renderNavigate(false);
    const event = { preventDefault: vi.fn() };

    navigate(event);

    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(guard.request).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('cancels the navigation and hands the push to request while armed (AC-1)', () => {
    const { guard, navigate } = renderNavigate(true);
    const event = { preventDefault: vi.fn() };

    navigate(event);

    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    vi.mocked(guard.request).mock.calls[0]?.[0]();
    expect(push).toHaveBeenCalledExactlyOnceWith('/en/projects');
  });
});
