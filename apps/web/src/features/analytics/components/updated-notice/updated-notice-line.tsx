'use client';

import { CircleCheck } from 'lucide-react';
import type { ReactElement } from 'react';
import { useI18n } from '@/features/i18n';
import { useUpdatedNotice } from '../../hooks/use-updated-notice';

export function UpdatedNoticeLine(): ReactElement | null {
  const { messages } = useI18n();
  if (!useUpdatedNotice()) return null;
  const { title, text } = messages.dashboard.updated;

  return (
    <p className="notice-line border-success bg-success-soft">
      <CircleCheck aria-hidden="true" className="line-icon text-success" />
      <span>
        <span className="font-medium">{title}</span> {text}
      </span>
    </p>
  );
}
