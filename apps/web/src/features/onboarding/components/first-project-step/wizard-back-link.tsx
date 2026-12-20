'use client';

import { ArrowLeft } from 'lucide-react';
import { GuardedLink } from '@/components/ui/guarded-link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { buttonVariants } from '@/styles/button-variants';

export function WizardBackLink() {
  const { locale, messages } = useI18n();

  return (
    <GuardedLink
      href={`/${locale}/welcome`}
      className={cn(buttonVariants({ variant: 'outline' }), 'sm:mr-auto')}
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {messages.onboarding.back}
    </GuardedLink>
  );
}
