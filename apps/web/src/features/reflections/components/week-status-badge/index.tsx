'use client';

import { Hourglass } from 'lucide-react';
import { FinalizedBadge } from '@/components/ui/finalized-badge';
import { useI18n } from '@/features/i18n';
import type { PastWeek } from '../../types';

export function WeekStatusBadge({ status }: { status: PastWeek['status'] }) {
  const { messages } = useI18n();

  return status === 'finalized' ? (
    <FinalizedBadge />
  ) : (
    <span className="badge badge-warning whitespace-nowrap">
      <Hourglass aria-hidden="true" className="size-3" />
      {messages.reflections.overview.pending}
    </span>
  );
}
