'use client';

import type { ReactElement } from 'react';
import { ComparisonSection } from '@/components/ui/comparison-section';
import { VersionPills } from '@/components/ui/version-pills';
import { useI18n } from '@/features/i18n';
import { useComparedVersion } from '@/hooks/use-compared-version';
import type { WeekVersionView } from '../../types';

type WeekSectionsProps = {
  current: WeekVersionView;
  original: WeekVersionView | null;
};

/** The cards and the comparison of the chosen version of the week's plan. */
export function WeekSections({ current, original }: WeekSectionsProps): ReactElement {
  const { messages } = useI18n();
  const { isOriginal, select } = useComparedVersion();
  const shown = original && isOriginal ? original : current;

  return (
    <>
      {shown.summary}
      <ComparisonSection
        title={messages.dashboard.comparison.title}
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
    </>
  );
}
