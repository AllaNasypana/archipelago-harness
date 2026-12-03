'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from 'react';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useI18n } from '@/features/i18n';

/**
 * The "changed elsewhere" state of the Edit page. It lives above the form, which is keyed by the
 * Edit page `version`, so it survives the remount that shows the reloaded values (AC-3).
 * `version` is the one on the page: a re-read that ends with the same one found nothing new,
 * so the flag clears and `errors.unexpected` is shown.
 */
export function useStaleEdit(version?: number) {
  const router = useRouter();
  const { messages } = useI18n();
  const errorToast = useErrorToast();
  const [isStale, setIsStale] = useState(false);
  const [isRefreshing, startRefresh] = useTransition();
  const staleVersion = useRef<number | undefined>(undefined);
  const wasRefreshing = useRef(false);

  /** The page is shown again after Activity hid it: no conflict banner (AC-3). */
  useLayoutEffect(() => () => setIsStale(false), []);

  /** Acts once, on the edge where the re-read started by `onStale` ends. */
  useEffect(() => {
    if (isRefreshing) {
      wasRefreshing.current = true;
      return;
    }
    if (!wasRefreshing.current) return;
    wasRefreshing.current = false;
    if (version === undefined || version !== staleVersion.current) return;
    setIsStale(false);
    errorToast.show({ tone: 'destructive', title: messages.errors.unexpected });
  }, [isRefreshing, version, errorToast, messages]);

  function onStale() {
    staleVersion.current = version;
    setIsStale(true);
    startRefresh(() => router.refresh());
  }

  return { isStale, isRefreshing, onStale, onSubmitStart: () => setIsStale(false) };
}
