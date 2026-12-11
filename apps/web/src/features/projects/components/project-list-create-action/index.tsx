'use client';

import { Plus } from 'lucide-react';
import { ButtonLink } from '@/components/ui/button-link';
import { useI18n, type Locale } from '@/features/i18n';
import { useProjectListCreateVisibility } from '../../hooks/use-project-list-create-visibility';

/**
 * Create Project for the header; an empty Active or All view carries its own Create instead (C2).
 */
export function ProjectListCreateAction({ locale }: { locale: Locale }) {
  const { messages } = useI18n();
  if (!useProjectListCreateVisibility()) return null;

  return (
    <ButtonLink href={`/${locale}/projects/create`} className="w-full sm:w-auto">
      <Plus aria-hidden="true" className="size-4" />
      {messages.projects.list.create}
    </ButtonLink>
  );
}
