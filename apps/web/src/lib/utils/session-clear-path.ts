/** The route that clears the ended session and leads to Session Expired or Login (pattern 02). */
export function sessionClearPath(locale: string, returnTo: string | null): string {
  const params = new URLSearchParams({ locale });
  if (returnTo !== null) params.set('returnTo', returnTo);
  return `/api/session/clear?${params}`;
}
