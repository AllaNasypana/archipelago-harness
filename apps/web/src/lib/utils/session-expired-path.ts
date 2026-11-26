import type { SessionEndedCode } from './session-ended';

export function sessionExpiredReason(code: SessionEndedCode): 'expired' | 'replaced' {
  return code === 'session_expired' ? 'expired' : 'replaced';
}

export function sessionExpiredPath(
  locale: string,
  code: SessionEndedCode,
  returnTo: string | null,
): string {
  const params = new URLSearchParams({ reason: sessionExpiredReason(code) });
  if (returnTo !== null) params.set('returnTo', returnTo);
  return `/${locale}/session-expired?${params}`;
}
