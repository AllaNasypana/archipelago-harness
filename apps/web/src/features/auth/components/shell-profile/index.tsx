import type { Locale } from '@/features/i18n';
import { requireAccount } from '../../utils/require-account';
import { ShellProfileMenu } from '../shell-profile-menu';

type ShellProfileProps = { locale: Locale };

export async function ShellProfile({ locale }: ShellProfileProps) {
  const account = await requireAccount(locale);
  return <ShellProfileMenu fullName={account?.fullName ?? null} />;
}
