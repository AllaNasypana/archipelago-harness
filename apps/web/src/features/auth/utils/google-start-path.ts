import type { Locale } from '@/features/i18n';
import type { GoogleSignInOrigin } from '../types';

type GoogleStartPathInput = GoogleSignInOrigin & { locale: Locale; timeZone?: string };

export function googleStartPath({
  from,
  locale,
  timeZone,
  reason,
  returnTo,
}: GoogleStartPathInput): string {
  const params = new URLSearchParams({ from, locale });
  if (timeZone !== undefined) params.set('timeZone', timeZone);
  if (reason !== undefined) params.set('reason', reason);
  if (returnTo !== undefined) params.set('returnTo', returnTo);
  return `/api/auth/google/start?${params}`;
}
