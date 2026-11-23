import 'server-only';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { Locale } from '@/features/i18n';
import { getAccount, type Account } from '@/lib/api/get-account';
import { isSessionEndedCode, SESSION_MISSING_CODE } from '@/lib/utils/session-ended';
import { RETURN_TO_HEADER } from '../constants';

// One NestJS call per request render; only the never-throwing read is cached, the redirect is not.
const readAccount = cache(getAccount);

async function clearRoute(locale: Locale): Promise<string> {
  const params = new URLSearchParams({ locale });
  const returnTo = (await headers()).get(RETURN_TO_HEADER);
  if (returnTo !== null) params.set('returnTo', returnTo);
  return `/api/session/clear?${params}`;
}

/** The signed-in account, `null` when it could not be read, or a redirect when the session is gone. */
export async function requireAccount(locale: Locale): Promise<Account | null> {
  const result = await readAccount();
  if (result.ok) {
    const { fullName, email, emailVerified } = result.data;
    return { fullName, email, emailVerified };
  }
  const { code } = result.error;
  if (isSessionEndedCode(code) || code === SESSION_MISSING_CODE) redirect(await clearRoute(locale));
  return null;
}
