import { createContext } from 'react';

/** Where the guard's question is asked: over a page, or over an open dialog. */
export type GuardScope = 'page' | 'dialog';

export type LeaveGuard = {
  arm: (onDiscard: () => void, scope?: GuardScope) => void;
  disarm: () => void;
  leave: () => Promise<void>;
  dropSentinel: () => Promise<void>;
  request: (action: () => void) => void;
  isArmed: () => boolean;
};

export const LeaveGuardContext = createContext<LeaveGuard | null>(null);
