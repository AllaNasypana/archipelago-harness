'use client';

import { Lock } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { PageStateBlock } from '@/components/ui/page-state-block';
import { useI18n } from '@/features/i18n';

export function AccessDeniedPage() {
  const { locale, messages } = useI18n();

  return (
    <>
      <title>{messages.accessDenied.pageTitle}</title>
      <PageStateBlock
        icon={Lock}
        tone="bg-warning-soft text-warning"
        code="403"
        title={messages.accessDenied.title}
        text={messages.accessDenied.text}
        actions={
          <ButtonLink href={`/${locale}/dashboard`}>{messages.notFound.goToDashboard}</ButtonLink>
        }
      />
    </>
  );
}
