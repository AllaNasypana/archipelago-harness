'use client';

import { ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { TooltipProvider } from '@/components/ui/tooltip';
import { useI18n } from '@/features/i18n';
import { useSidebarCollapse } from './use-sidebar-collapse';
import { cn } from '@/lib/utils/cn';
import { SidebarNav } from '@/components/layout/sidebar-nav';

export type AppSidebarProps = {
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => Promise<void> | void;
};

export function AppSidebar({ collapsed, onCollapsedChange }: AppSidebarProps) {
  const { messages } = useI18n();
  const { isCollapsed, toggle } = useSidebarCollapse(collapsed, onCollapsedChange);
  const navId = useId();
  const ToggleIcon = isCollapsed ? ChevronsRight : ChevronsLeft;

  return (
    <nav
      id={navId}
      aria-label={messages.appShell.nav.label}
      className={cn(
        'hidden shrink-0 flex-col gap-4 border-r bg-card p-3 md:flex',
        isCollapsed ? 'w-16' : 'w-60',
      )}
    >
      <TooltipProvider>
        <SidebarNav isCollapsed={isCollapsed} />
      </TooltipProvider>
      <Button
        variant="ghost"
        aria-expanded={!isCollapsed}
        aria-controls={navId}
        onClick={toggle}
        className="justify-start px-3 text-muted-foreground"
      >
        <ToggleIcon aria-hidden="true" className="size-5 shrink-0" />
        <span className={isCollapsed ? 'sr-only' : undefined}>
          {isCollapsed ? messages.appShell.expand : messages.appShell.collapse}
        </span>
      </Button>
    </nav>
  );
}
