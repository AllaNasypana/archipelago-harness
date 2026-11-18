import { ProfileMenu } from '@/components/layout/profile-menu';
import type { Locale } from '@/features/i18n';
import { requireAccount } from '../utils/require-account';
import { LogOutButton } from './log-out-button';

type ShellProfileProps = { locale: Locale };

export async function ShellProfile({ locale }: ShellProfileProps) {
  const account = await requireAccount(locale);
  return <ProfileMenu fullName={account?.fullName ?? null} logOut={<LogOutButton />} />;
}
