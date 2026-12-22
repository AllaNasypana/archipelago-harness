import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import type { WeekView } from '../types';
import { useWeekCalendar } from './use-week-calendar';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

const VIEW = {
  today: '2026-11-25',
  weekStart: '2026-11-23',
  weekEnd: '2026-11-29',
} as unknown as WeekView;

function renderCalendar(isArmed: boolean) {
  const guard = fakeLeaveGuard({ isArmed: vi.fn(() => isArmed) });
  const Guard = guardWrapper(guard);
  const wrapper = ({ children }: { children: ReactNode }) => <Guard>{children}</Guard>;
  return { guard, ...renderHook(() => useWeekCalendar('en', VIEW, 'plan'), { wrapper }) };
}

beforeEach(() => push.mockReset());

describe('useWeekCalendar handleChoose with the leave guard (US-06-08-web AC-1)', () => {
  it('asks for another week while armed and pushes only when the request runs (AC-1)', () => {
    const { result, guard } = renderCalendar(true);

    result.current.handleChoose('2026-12-02');

    expect(guard.request).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    vi.mocked(guard.request).mock.calls[0]?.[0]();
    expect(push).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a day of the shown week, armed or not (AC-1)', () => {
    const { result, guard } = renderCalendar(true);

    result.current.handleChoose('2026-11-26');

    expect(guard.request).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('pushes at once for another week when not armed (AC-1)', () => {
    const { result, guard } = renderCalendar(false);

    result.current.handleChoose('2026-12-02');

    expect(guard.request).not.toHaveBeenCalled();
    expect(push).toHaveBeenCalledTimes(1);
  });
});
