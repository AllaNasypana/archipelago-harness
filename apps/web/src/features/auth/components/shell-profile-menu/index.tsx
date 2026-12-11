'use client';

import { ProfileMenu } from '@/components/layout/profile-menu';
import { useLogOut } from '../../hooks/use-log-out';

/** Sits above the menu, so the Log out lock and toast survive every open and close. */
export function ShellProfileMenu({ fullName }: { fullName: string | null }) {
  const { handleLogOut } = useLogOut();

  return <ProfileMenu fullName={fullName} onLogOut={handleLogOut} />;
}
