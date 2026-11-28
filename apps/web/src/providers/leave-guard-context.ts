import { createContext } from 'react';

export type LeaveGuard = {
  arm: (onDiscard: () => void) => void;
  disarm: () => void;
  leave: () => Promise<void>;
  dropSentinel: () => Promise<void>;
  request: (action: () => void) => void;
  isArmed: () => boolean;
};

export const LeaveGuardContext = createContext<LeaveGuard | null>(null);
