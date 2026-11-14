import 'server-only';
import { parseOrigin } from '@/lib/utils/parse-origin';

/** Origin of the private NestJS API; read per call, never exposed to the browser. */
export function parseApiBaseUrl(env: Record<string, string | undefined>): string {
  return parseOrigin(env, 'API_BASE_URL');
}
