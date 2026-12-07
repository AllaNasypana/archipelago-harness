'use client';

import { SearchX } from 'lucide-react';
import { PageHeader } from '@/components/ui/page-header';
import { StateBlock } from '@/components/ui/state-block';
import { useI18n } from '@/features/i18n';

export function GoalNotFound() {
  const { locale, messages } = useI18n();
  const text = messages.goals.details;

  return (
    <>
      <PageHeader
        backHref={`/${locale}/goals`}
        backLabel={messages.appShell.nav.goals}
        title={text.heading}
      />
      <StateBlock
        icon={SearchX}
        tone="bg-muted text-muted-foreground"
        title={text.notFound.title}
        text={text.notFound.text}
      />
    </>
  );
}
