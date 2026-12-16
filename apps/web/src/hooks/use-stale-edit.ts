'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useErrorToast } from '@/hooks/use-error-toast';
import { useI18n } from '@/features/i18n';
import { useRefreshTransition } from '@/hooks/use-refresh-transition';

/**
 * The "changed elsewhere" state of the Edit page. It lives above the form, which is keyed by the
 * Edit page `version`, so it survives the remount that shows the reloaded values (AC-3).
 * `version` is the one on the page: a re-read that ends with the same one found nothing new,
 * so the flag clears and `errors.unexpected` is shown. A caller whose form was opened on an older
 * version passes it to `onStale` as the baseline: only a re-read that ends on that version found
 * nothing new. `onSubmitStart` drops that check.
 * A caller that reads the data itself passes `custom`: its `reread` replaces the router refresh
 * and resolves `false` when it found nothing new, which clears the flag and calls `onUnchanged`
 * instead of the toast.
 */
export function useStaleEdit(
  version?: number,
  custom?: { reread: () => Promise<boolean>; onUnchanged: () => void },
) {
  const router = useRouter();
  const { messages } = useI18n();
  const errorToast = useErrorToast();
  const [isStale, setIsStale] = useState(false);
  const [isRefreshing, startRefresh] = useRefreshTransition();
  const staleVersion = useRef<number | undefined>(undefined);
  const wasRefreshing = useRef(false);
  const foundNew = useRef(true);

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
    if (custom) {
      if (!foundNew.current) custom.onUnchanged();
      return;
    }
    if (version === undefined || version !== staleVersion.current) return;
    setIsStale(false);
    errorToast.show({ tone: 'destructive', title: messages.errors.unexpected });
  }, [isRefreshing, version, custom, errorToast, messages]);

  function onStale(baseline?: number) {
    staleVersion.current = baseline ?? version;
    setIsStale(true);
    if (!custom) {
      startRefresh(() => router.refresh());
      return;
    }
    startRefresh(async () => {
      foundNew.current = await custom.reread();
      if (!foundNew.current) setIsStale(false);
    });
  }

  function onSubmitStart() {
    staleVersion.current = undefined;
    setIsStale(false);
  }

  return { isStale, isRefreshing, onStale, onSubmitStart };
}
