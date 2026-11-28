import { use } from 'react';
import { LeaveGuardContext, type LeaveGuard } from '@/providers/leave-guard-context';

export function useLeaveGuard(): LeaveGuard {
  const guard = use(LeaveGuardContext);
  if (!guard) throw new Error('useLeaveGuard needs a LeaveGuardProvider above it');
  return guard;
}
