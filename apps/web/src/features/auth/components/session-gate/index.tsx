import type { Locale } from '@/features/i18n';
import { requireAccount } from '../../utils/require-account';

/** Reads the session only for its redirect on an ended session; renders nothing. */
export async function SessionGate({ locale }: { locale: Locale }): Promise<null> {
  await requireAccount(locale);
  return null;
}
