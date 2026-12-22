import 'server-only';
import { parseOrigin } from '@/lib/utils/parse-origin';

export function parseAppOrigin(env: Record<string, string | undefined>): string {
  return parseOrigin(env, 'APP_ORIGIN');
}

/** A URL on the public application origin, never on the request URL (D-06-21). */
export function appUrl(path: string): URL {
  return new URL(path, parseAppOrigin(process.env));
}
