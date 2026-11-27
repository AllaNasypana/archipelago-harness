'use client';

import { SearchX } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { PageStateBlock } from '@/components/ui/page-state-block';
import { useI18n } from '@/features/i18n';

export function NotFoundPage() {
  const { locale, messages } = useI18n();

  return (
    <PageStateBlock
      icon={SearchX}
      tone="bg-muted text-muted-foreground"
      code="404"
      title={messages.notFound.title}
      text={messages.notFound.text}
      actions={
        <ButtonLink href={`/${locale}/dashboard`}>{messages.notFound.goToDashboard}</ButtonLink>
      }
    />
  );
}
