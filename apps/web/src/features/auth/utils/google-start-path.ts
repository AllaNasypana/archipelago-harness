import type { GoogleStartQuery } from '../types';

export function googleStartPath({
  from,
  locale,
  timeZone,
  reason,
  returnTo,
}: GoogleStartQuery): string {
  const params = new URLSearchParams({ from, locale });
  if (timeZone !== undefined) params.set('timeZone', timeZone);
  if (reason !== undefined) params.set('reason', reason);
  if (returnTo !== undefined) params.set('returnTo', returnTo);
  return `/api/auth/google/start?${params}`;
}
