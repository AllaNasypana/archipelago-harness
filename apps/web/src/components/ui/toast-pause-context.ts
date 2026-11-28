import { createContext, use } from 'react';

export const ToastPauseContext = createContext<boolean | null>(null);

export function useIsToastPaused(): boolean {
  const isPaused = use(ToastPauseContext);
  if (isPaused === null) throw new Error('useIsToastPaused needs a Toaster above it');
  return isPaused;
}
