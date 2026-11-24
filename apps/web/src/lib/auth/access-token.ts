import 'server-only';

/** The `sub` claim of an access token the api just issued; the signature is not checked here. */
export function subjectOf(accessToken: string): string | null {
  const segments = accessToken.split('.');
  if (segments.length !== 3) return null;
  try {
    const payload: unknown = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf8'));
    if (typeof payload !== 'object' || payload === null) return null;
    const { sub } = payload as { sub?: unknown };
    return typeof sub === 'string' && sub !== '' ? sub : null;
  } catch {
    return null;
  }
}
