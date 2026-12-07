'use client';

import { isLocale, useI18n } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { internalReturnPath } from '@/lib/utils/internal-return-path';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { sessionClearPath } from '@/lib/utils/session-clear-path';

/**
 * Returns a handler: `true` when the BFF body says the session is gone and the page was replaced by
 * the route that clears it and leads on to Session Expired or Login. A `GET` read ends no session
 * itself (D-03-41), so the clear step is the page's.
 */
export function useSessionClearRedirect(): (body: unknown) => boolean {
  const { locale } = useI18n();
  const { disarm } = useLeaveGuard();

  return (body) => {
    const code = bffErrorCode(body);
    if (!isSessionEndedCode(code) && code !== SESSION_MISSING_CODE) return false;
    const { pathname, search } = window.location;
    disarm();
    window.location.replace(
      sessionClearPath(locale, internalReturnPath(pathname + search, isLocale)),
    );
    return true;
  };
}
