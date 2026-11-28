'use client';

import { useId } from 'react';
import { GuardedLink } from '@/components/ui/guarded-link';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '@/components/ui/tooltip';
import { useI18n } from '@/features/i18n';
import { useNavItems, type NavLink } from '@/hooks/use-nav-items';
import { cn } from '@/lib/utils/cn';

export type SidebarNavProps = { isCollapsed?: boolean; onNavigate?: () => void };

type NavListProps = { items: NavLink[] } & SidebarNavProps & { labelledBy?: string };

function NavList({ items, isCollapsed, onNavigate, labelledBy }: NavListProps) {
  return (
    <ul aria-labelledby={labelledBy} className="flex flex-col gap-1">
      {items.map(({ key, href, label, icon: Icon, isActive }) => {
        const link = (
          <GuardedLink
            href={href}
            aria-current={isActive ? 'page' : undefined}
            onClick={onNavigate}
            className={cn(
              'focus-ring flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors',
              isActive
                ? 'bg-primary-soft text-primary font-medium'
                : 'text-foreground hover:bg-muted active:bg-pressed',
            )}
          >
            <Icon aria-hidden="true" className="size-5 shrink-0" />
            <span className={isCollapsed ? 'sr-only' : undefined}>{label}</span>
          </GuardedLink>
        );
        return (
          <li key={key}>
            {isCollapsed ? (
              <TooltipRoot>
                <TooltipTrigger asChild>{link}</TooltipTrigger>
                <TooltipContent side="right">{label}</TooltipContent>
              </TooltipRoot>
            ) : (
              link
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function SidebarNav({ isCollapsed, onNavigate }: SidebarNavProps) {
  const { locale, messages } = useI18n();
  const items = useNavItems(locale, messages.appShell.nav);
  const headingId = useId();
  const common = { isCollapsed, onNavigate };

  return (
    <div className="flex flex-1 flex-col gap-6">
      <NavList items={items.filter(({ group }) => group === 'main')} {...common} />
      <div className="flex flex-col gap-2">
        <p
          id={headingId}
          className={cn('px-3 text-xs text-muted-foreground', isCollapsed && 'sr-only')}
        >
          {messages.appShell.nav.workspace}
        </p>
        <NavList
          items={items.filter(({ group }) => group === 'workspace')}
          labelledBy={headingId}
          {...common}
        />
      </div>
    </div>
  );
}
