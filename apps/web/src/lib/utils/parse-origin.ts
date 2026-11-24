/** Messages name the rule only, never the value. */
export function parseOrigin(env: Record<string, string | undefined>, name: string): string {
  const value = env[name];
  if (!value) throw new Error(`${name} is missing`);

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${name} is not a valid URL`);
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`${name} must use http or https`);
  }
  if (url.origin !== value) {
    throw new Error(`${name} must be an origin only: scheme, host and optional port`);
  }
  return value;
}
