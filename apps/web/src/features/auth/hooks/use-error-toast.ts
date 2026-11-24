'use client';

import { useEffect, useRef } from 'react';
import {
  dismissErrorToast,
  showErrorToast,
  type ErrorToastContent,
  type ToastId,
} from '@/components/ui/error-toast';

/** At most one error toast of a form at a time; it is dismissed when the form unmounts (§7). */
export function useErrorToast() {
  const toastId = useRef<ToastId | null>(null);

  function clear() {
    if (toastId.current !== null) dismissErrorToast(toastId.current);
    toastId.current = null;
  }

  function show(content: ErrorToastContent) {
    clear();
    toastId.current = showErrorToast(content);
  }

  useEffect(() => clear, []);

  return { show, clear };
}
