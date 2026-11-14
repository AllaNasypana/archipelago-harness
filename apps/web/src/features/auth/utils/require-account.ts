import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Locale } from '@/features/i18n';
import { getAccount } from '@/lib/api/get-account';

// One NestJS call per request render; only the never-throwing read is cached, the redirect is not.
const readAccount = cache(getAccount);

/** The signed-in account, `null` when it could not be read, or a redirect when NestJS refuses the session. */
export async function requireAccount(locale: Locale): Promise<{ fullName: string } | null> {
  const result = await readAccount();
  if (result.ok) return { fullName: result.data.fullName };
  if (result.error.code === 'session_invalid') redirect(`/api/session/clear?locale=${locale}`);
  return null;
}
