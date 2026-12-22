'use client';

import { GuardedLink } from '@/components/ui/guarded-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from '@/styles/button-variants';

export function SkipSetupLink() {
  const { locale, messages } = useI18n();

  return (
    <GuardedLink
      href={`/${locale}/dashboard`}
      className={cn(
        buttonVariants({ variant: 'ghost' }),
        '-mr-2 h-auto min-h-9 text-right text-muted-foreground',
      )}
    >
      {messages.onboarding.skipSetup}
    </GuardedLink>
  );
}
