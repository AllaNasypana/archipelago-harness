'use client';

import { useI18n } from '@/features/i18n';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { internalReturnPath } from '../utils/internal-return-path';
import { sessionExpiredPath } from '../utils/session-expired-path';

function codeOf(body: unknown): unknown {
  return typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>).code
    : undefined;
}

/** Returns a handler: `true` when the BFF body says the session is gone and the page was replaced. */
export function useSessionEndedRedirect(): (body: unknown) => boolean {
  const { locale } = useI18n();

  return (body) => {
    const code = codeOf(body);
    if (isSessionEndedCode(code)) {
      const { pathname, search } = window.location;
      window.location.replace(
        sessionExpiredPath(locale, code, internalReturnPath(pathname + search)),
      );
      return true;
    }
    if (code === SESSION_MISSING_CODE) {
      window.location.replace(`/${locale}/login`);
      return true;
    }
    return false;
  };
}
