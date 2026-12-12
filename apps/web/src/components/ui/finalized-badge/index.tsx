'use client';

import { LockBadge } from '@/components/ui/lock-badge';
import { useI18n } from '@/features/i18n';

/** The badge of an item whose week is finalized. */
export function FinalizedBadge() {
  const { messages } = useI18n();

  return <LockBadge>{messages.common.finalized}</LockBadge>;
}
