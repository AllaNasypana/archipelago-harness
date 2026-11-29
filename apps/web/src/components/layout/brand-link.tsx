'use client';

import { buttonVariants } from '@/components/ui/button-variants';
import { GuardedLink } from '@/components/ui/guarded-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { Logo } from './logo';

/** The header brand: one link to the Dashboard in the current locale (signed-in shell only). */
export function BrandLink() {
  const { locale, messages } = useI18n();

  return (
    <GuardedLink
      href={`/${locale}/dashboard`}
      className={cn(buttonVariants({ variant: 'ghost' }), 'px-1 text-xl font-semibold sm:px-2')}
    >
      <Logo />
      <span className="sr-only">, {messages.appShell.nav.dashboard}</span>
    </GuardedLink>
  );
}
