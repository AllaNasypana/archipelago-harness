import 'server-only';
import { cache } from 'react';
import type { Locale } from '@/features/i18n';
import { getAccount, type Account } from '@/lib/api/get-account';
import { redirectIfSessionEnded } from './redirect-if-session-ended';

// One NestJS call per request render; only the never-throwing read is cached, the redirect is not.
const readAccount = cache(getAccount);

/** The signed-in account, `null` when it could not be read, or a redirect when the session is gone. */
export async function requireAccount(locale: Locale): Promise<Account | null> {
  const result = await readAccount();
  if (result.ok) {
    const { fullName, email, emailVerified } = result.data;
    return { fullName, email, emailVerified };
  }
  await redirectIfSessionEnded(locale, result.error.code);
  return null;
}
