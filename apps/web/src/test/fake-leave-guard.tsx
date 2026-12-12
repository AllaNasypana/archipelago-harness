import type { ReactNode } from 'react';
import { LeaveGuardContext, type LeaveGuard } from '@/providers/leave-guard-context';

/** A guard of spies for specs of a hook that only calls the guard. */
export function fakeLeaveGuard(overrides: Partial<LeaveGuard> = {}): LeaveGuard {
  return {
    arm: vi.fn(),
    disarm: vi.fn(),
    leave: vi.fn(() => Promise.resolve()),
    dropSentinel: vi.fn(() => Promise.resolve()),
    remarkSentinel: vi.fn(),
    request: vi.fn(),
    isArmed: vi.fn(() => false),
    ...overrides,
  };
}

export function guardWrapper(guard: LeaveGuard) {
  return function GuardWrapper({ children }: { children: ReactNode }) {
    return <LeaveGuardContext value={guard}>{children}</LeaveGuardContext>;
  };
}
