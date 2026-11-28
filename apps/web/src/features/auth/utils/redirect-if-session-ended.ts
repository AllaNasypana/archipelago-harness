import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import type { Locale } from '@/features/i18n';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { RETURN_TO_HEADER } from '../constants';

async function clearRoute(locale: Locale): Promise<string> {
  const params = new URLSearchParams({ locale });
  const returnTo = (await headers()).get(RETURN_TO_HEADER);
  if (returnTo !== null) params.set('returnTo', returnTo);
  return `/api/session/clear?${params}`;
}

/** Redirects to the session clear route when the code says the session is gone; else returns. */
export async function redirectIfSessionEnded(locale: Locale, code: string): Promise<void> {
  if (isSessionEndedCode(code) || code === SESSION_MISSING_CODE) redirect(await clearRoute(locale));
}
