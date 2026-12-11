'use client';

import { PillLink } from '@/components/ui/pill-link';
import { useI18n } from '@/features/i18n';
import { useProjectStatusFilter } from '../../hooks/use-project-status-filter';

export function ProjectStatusFilter() {
  const { messages } = useI18n();
  const { filterLabel, filters } = messages.projects.list;
  const { pills } = useProjectStatusFilter();

  return (
    <nav aria-label={filterLabel} className="flex flex-wrap gap-2">
      {pills.map(({ value, href, selected }) => (
        <PillLink key={value} href={href} selected={selected}>
          {filters[value]}
        </PillLink>
      ))}
    </nav>
  );
}
