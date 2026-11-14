import 'server-only';

/** The rightmost `X-Forwarded-For` entry, which the trusted proxy appended; not validated. */
export function clientIpFrom(headers: Headers): string | null {
  const entries = headers.get('x-forwarded-for')?.split(',') ?? [];
  return entries.at(-1)?.trim() || null;
}
