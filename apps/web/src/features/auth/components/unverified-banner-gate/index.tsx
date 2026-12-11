import { cookies } from 'next/headers';
import type { ReactElement } from 'react';
import type { Locale } from '@/features/i18n';
import { isBannerDismissed } from '@/lib/auth/unverified-banner-cookie';
import { isUnverifiedBannerShown } from '../../utils/is-unverified-banner-shown';
import { requireAccount } from '../../utils/require-account';
import { UnverifiedBanner } from './unverified-banner';

/** Decides on the server, so the client component gets no props and no account data. */
export async function UnverifiedBannerGate({
  locale,
}: {
  locale: Locale;
}): Promise<ReactElement | null> {
  const account = await requireAccount(locale);
  const isDismissed = isBannerDismissed(await cookies());
  return isUnverifiedBannerShown(account, isDismissed) ? <UnverifiedBanner /> : null;
}
