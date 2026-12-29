'use client';

import type { ReactElement } from 'react';
import { ComparisonSection } from '@/components/ui/comparison-section';
import { VersionPills } from '@/components/ui/version-pills';
import { useI18n } from '@/features/i18n';
import { useComparedVersion } from '@/hooks/use-compared-version';
import type { DashboardVersionView } from '../../types';

type DashboardSectionsProps = {
  current: DashboardVersionView;
  original: DashboardVersionView | null;
};

/** The sections that follow the Current or Original choice, which all of them read. */
export function DashboardSections({ current, original }: DashboardSectionsProps): ReactElement {
  const { messages } = useI18n();
  const { isOriginal, select } = useComparedVersion();
  const text = messages.dashboard.comparison;
  const shown = original && isOriginal ? original : current;

  return (
    <>
      {shown.summary}
      <ComparisonSection
        title={text.title}
        pillsLabel={messages.focus.comparison.versionGroup}
        pills={
          original ? (
            <VersionPills
              current={current.number}
              original={original.number}
              isOriginal={isOriginal}
              onSelect={select}
            />
          ) : undefined
        }
      >
        {shown.comparison}
      </ComparisonSection>
      {shown.focusGoals}
      {shown.insights}
    </>
  );
}
