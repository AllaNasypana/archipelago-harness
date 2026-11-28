'use client';

import Link from 'next/link';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { useProjectStatusFilter } from '../hooks/use-project-status-filter';

export function ProjectStatusFilter() {
  const { messages } = useI18n();
  const { filterLabel, filters } = messages.projects.list;
  const { pills } = useProjectStatusFilter();

  return (
    <nav aria-label={filterLabel} className="flex flex-wrap gap-2">
      {pills.map(({ value, href, selected }) => (
        <Link
          key={value}
          href={href}
          aria-current={selected ? 'page' : undefined}
          className={cn(
            'focus-ring inline-flex h-8 items-center rounded-full border px-3 text-sm transition-colors',
            selected
              ? 'border-primary bg-primary-soft font-medium text-primary'
              : 'border-input bg-card text-foreground hover:bg-muted active:bg-pressed',
          )}
        >
          {filters[value]}
        </Link>
      ))}
    </nav>
  );
}
