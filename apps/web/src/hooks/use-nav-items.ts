import { usePathname } from 'next/navigation';
import { navItems, type NavItem, type NavKey } from '@/components/layout/nav-items';
import { isActivePath } from '@/lib/utils/active-path';

type NavLabels = Record<NavKey, string>;
export type NavLink = Pick<NavItem, 'key' | 'icon' | 'group'> & {
  href: string;
  label: string;
  isActive: boolean;
};

/** The sidebar items with their locale-prefixed href and whether the current path is under them. */
export function useNavItems(locale: string, labels: NavLabels): NavLink[] {
  const pathname = usePathname();

  return navItems.map(({ key, path, icon, group }) => ({
    key,
    icon,
    group,
    href: `/${locale}${path}`,
    label: labels[key],
    isActive: isActivePath(pathname, locale, path),
  }));
}
