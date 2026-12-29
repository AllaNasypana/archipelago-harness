'use client';

import type { ReactElement } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { useI18n } from '@/features/i18n';

export function OverviewHeader(): ReactElement {
  const { messages } = useI18n();
  const { heading, subtitle } = messages.reflections.overview;

  return <PageHeader title={heading} subtitle={subtitle} />;
}
