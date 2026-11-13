import 'server-only';

/** Messages name the rule only, never the value. */
export function parseAppOrigin(env: Record<string, string | undefined>): string {
  const value = env.APP_ORIGIN;
  if (!value) throw new Error('APP_ORIGIN is missing');

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error('APP_ORIGIN is not a valid URL');
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('APP_ORIGIN must use http or https');
  }
  if (url.origin !== value) {
    throw new Error('APP_ORIGIN must be an origin only: scheme, host and optional port');
  }
  return value;
}
