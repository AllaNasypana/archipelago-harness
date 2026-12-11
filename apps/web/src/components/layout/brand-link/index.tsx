'use client';

import { buttonVariants } from '@/components/ui/button-variants';
import { GuardedLink } from '@/components/ui/guarded-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { LogoMark } from '@/components/layout/logo-mark';

/** The header brand: one link to the Dashboard in the current locale (signed-in shell only). */
export function BrandLink() {
  const { locale, messages } = useI18n();

  return (
    <GuardedLink
      href={`/${locale}/dashboard`}
      className={cn(buttonVariants({ variant: 'ghost' }), 'px-0 text-xl font-semibold sm:px-2')}
    >
      <LogoMark name={messages.common.appName} isCompactBelowXs />
      <span className="sr-only">, {messages.appShell.nav.dashboard}</span>
    </GuardedLink>
  );
}
