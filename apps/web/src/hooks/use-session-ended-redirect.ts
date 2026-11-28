'use client';

import { isLocale, useI18n } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { bffErrorCode } from '@/lib/utils/bff-error-code';
import { internalReturnPath } from '@/lib/utils/internal-return-path';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { sessionExpiredPath } from '@/lib/utils/session-expired-path';

/** Returns a handler: `true` when the BFF body says the session is gone and the page was replaced. */
export function useSessionEndedRedirect(): (body: unknown) => boolean {
  const { locale } = useI18n();
  const { disarm } = useLeaveGuard();

  return (body) => {
    const code = bffErrorCode(body);
    if (isSessionEndedCode(code)) {
      const { pathname, search } = window.location;
      disarm();
      window.location.replace(
        sessionExpiredPath(locale, code, internalReturnPath(pathname + search, isLocale)),
      );
      return true;
    }
    if (code === SESSION_MISSING_CODE) {
      disarm();
      window.location.replace(`/${locale}/login`);
      return true;
    }
    return false;
  };
}
