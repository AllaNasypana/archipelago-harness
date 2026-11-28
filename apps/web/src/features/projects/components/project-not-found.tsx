'use client';

import { SearchX } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import { ProjectPageHeader } from './project-page-header';
import { StateBlock } from '@/components/ui/state-block';

export function ProjectNotFound() {
  const { locale, messages } = useI18n();
  const { details: text } = messages.projects;

  return (
    <>
      <ProjectPageHeader
        backHref={`/${locale}/projects`}
        backLabel={messages.appShell.nav.projects}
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
