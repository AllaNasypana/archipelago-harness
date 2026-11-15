import 'server-only';
import { parseOrigin } from '@/lib/utils/parse-origin';

/** Origin of the private NestJS API; read per call, never exposed to the browser. */
export function parseApiBaseUrl(env: Record<string, string | undefined>): string {
  return parseOrigin(env, 'API_BASE_URL');
}

/** Upper bound for one call to NestJS; an abort is an outage, never a session end (D-01-25). */
export const API_TIMEOUT_MS = 5_000;
