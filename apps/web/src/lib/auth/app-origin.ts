import 'server-only';
import { parseOrigin } from '@/lib/utils/parse-origin';

export function parseAppOrigin(env: Record<string, string | undefined>): string {
  return parseOrigin(env, 'APP_ORIGIN');
}
