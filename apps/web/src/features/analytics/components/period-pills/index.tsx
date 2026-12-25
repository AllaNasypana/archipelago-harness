'use client';

import type { ReactElement } from 'react';
import { PillLink } from '@/components/ui/pill-link';
import { useI18n } from '@/features/i18n';
import { usePeriodPills } from '../../hooks/use-period-pills';

export function PeriodPills(): ReactElement {
  const { messages } = useI18n();
  const { period } = messages.dashboard;
  const pills = usePeriodPills();

  return (
    <nav aria-label={period.label} className="flex flex-wrap gap-2">
      {pills.map(({ value, href, selected }) => (
        <PillLink key={value} href={href} selected={selected}>
          {period[value]}
        </PillLink>
      ))}
    </nav>
  );
}
