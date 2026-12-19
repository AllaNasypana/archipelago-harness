import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useWeeklyPlanCreate } from './use-weekly-plan-create';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }),
}));

/** A re-read that stays pending until `finish` is called, as a slow `router.refresh()`. */
function slowRefresh() {
  let finish: () => void = () => {};
  refresh.mockImplementation(() => new Promise<void>((resolve) => (finish = resolve)));
  return () => act(async () => finish());
}

function renderCreate() {
  const guard = fakeLeaveGuard();
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => <Guard>{children}</Guard>;
  return { guard, ...renderHook(() => useWeeklyPlanCreate(), { wrapper }) };
}

beforeEach(() => {
  refresh.mockReset();
});

describe('useWeeklyPlanCreate leave guard (US-06-08-web AC-1, AC-5, AC-6)', () => {
  it('puts the sentinel back once when the re-read of refused Goals ends, not while pending (AC-6)', async () => {
    const finish = slowRefresh();
    const { result, guard } = renderCreate();

    act(() => result.current.refreshGoals());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(guard.remarkSentinel).not.toHaveBeenCalled();
    await finish();
    expect(guard.remarkSentinel).toHaveBeenCalledTimes(1);
  });

  it('discard closes the form without the Cancel focus mark; cancel still focuses Create (AC-1)', () => {
    const { result } = renderCreate();
    const button = document.body.appendChild(document.createElement('button'));
    result.current.createRef.current = button;
    act(() => result.current.open());

    act(() => result.current.discard());

    expect(result.current.isOpen).toBe(false);
    expect(button).not.toHaveFocus();
    act(() => result.current.open());
    act(() => result.current.cancel());
    expect(button).toHaveFocus();
    button.remove();
  });
});
