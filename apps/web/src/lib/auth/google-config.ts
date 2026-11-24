import 'server-only';

export type GoogleConfig = { clientId: string; redirectUri: string };

function isHttpUrl(value: string): boolean {
  try {
    const { protocol } = new URL(value);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false;
  }
}

/** Throws a message that names the variable and never its value. */
export function parseGoogleConfig(env: Record<string, string | undefined>): GoogleConfig {
  const clientId = env.GOOGLE_CLIENT_ID;
  const redirectUri = env.GOOGLE_REDIRECT_URI;
  if (!clientId) throw new Error('GOOGLE_CLIENT_ID must be set');
  if (!redirectUri || !isHttpUrl(redirectUri)) {
    throw new Error('GOOGLE_REDIRECT_URI must be an absolute http or https URL');
  }
  return { clientId, redirectUri };
}
