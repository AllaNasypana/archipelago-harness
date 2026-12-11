'use client';

import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { useI18n } from '@/features/i18n';
import { useNavDrawer } from './use-nav-drawer';
import { SidebarNav } from '@/components/layout/sidebar-nav';

export function NavDrawer() {
  const { messages } = useI18n();
  const { isOpen, setIsOpen, close } = useNavDrawer();

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={messages.appShell.menu}
          className="shrink-0 md:hidden"
        >
          <Menu aria-hidden="true" className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent>
        <SheetTitle className="sr-only">{messages.appShell.menu}</SheetTitle>
        <nav aria-label={messages.appShell.nav.label} className="flex flex-1 flex-col pt-10">
          <SidebarNav onNavigate={close} />
        </nav>
      </SheetContent>
    </Sheet>
  );
}
