import {
  AlarmClockCheck,
  Calendar,
  House,
  Layers,
  RefreshCw,
  Settings,
  Target,
  User,
  type LucideIcon,
} from 'lucide-react';
import type { Messages } from '@/features/i18n';

export type NavKey = Exclude<keyof Messages['appShell']['nav'], 'workspace' | 'label'>;

export type NavItem = {
  key: NavKey;
  path: string;
  icon: LucideIcon;
  group: 'main' | 'workspace';
};

/** D17 order. */
export const navItems: NavItem[] = [
  { key: 'dashboard', path: '/dashboard', icon: House, group: 'main' },
  { key: 'projects', path: '/projects', icon: Layers, group: 'main' },
  { key: 'goals', path: '/goals', icon: Target, group: 'main' },
  { key: 'contributions', path: '/contributions', icon: Calendar, group: 'main' },
  { key: 'weeklyFocus', path: '/weekly-focus', icon: AlarmClockCheck, group: 'main' },
  { key: 'reflection', path: '/reflection', icon: RefreshCw, group: 'main' },
  { key: 'settings', path: '/settings', icon: Settings, group: 'workspace' },
  { key: 'account', path: '/account', icon: User, group: 'workspace' },
];
