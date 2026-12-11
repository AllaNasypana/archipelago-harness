import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { requireAccount } from '../../utils/require-account';
import { AccountEmail } from './account-email';

export async function AccountEmailGate({ locale }: { locale: Locale }): Promise<ReactElement> {
  const account = await requireAccount(locale);
  return <AccountEmail locale={locale} account={account} />;
}
