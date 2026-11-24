'use client';

import { use, useEffect, useState } from 'react';
import { GOOGLE_BUTTON_ID } from '../constants';
import { googleErrorQuerySchema } from '../schemas/google-error-query-schema';

const GOOGLE_ERROR_PARAM = 'google-error';

export function useGoogleSignInAlert(
  query: Promise<Record<string, string | string[] | undefined>>,
) {
  const shown = googleErrorQuerySchema.parse(use(query))[GOOGLE_ERROR_PARAM] ?? null;
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    if (shown === null) return;
    // Only `google-error` goes: a reload must not repeat the alert, while `reason` and `returnTo` stay.
    const url = new URL(document.URL);
    url.searchParams.delete(GOOGLE_ERROR_PARAM);
    window.history.replaceState(window.history.state, '', url);
  }, [shown]);

  function dismiss() {
    setIsDismissed(true);
    document.getElementById(GOOGLE_BUTTON_ID)?.focus();
  }

  return { kind: isDismissed ? null : shown, dismiss };
}
