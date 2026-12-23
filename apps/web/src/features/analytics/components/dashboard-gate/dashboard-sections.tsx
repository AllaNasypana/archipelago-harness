'use client';

import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import { useComparedVersion } from '@/hooks/use-compared-version';
import type { DashboardVersionView } from '../../types';
import { ComparisonSection } from './comparison-section';

type DashboardSectionsProps = {
  current: DashboardVersionView;
  original: DashboardVersionView | null;
};

/** The sections that follow the Current or Original choice, which all of them read. */
export function DashboardSections({ current, original }: DashboardSectionsProps): ReactElement {
  const { locale, messages } = useI18n();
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
            <>
              <PillButton pressed={!isOriginal} onClick={() => select(false)}>
                {formatMessage(text.currentVersion, {
                  version: formatInteger(locale, current.number),
                })}
              </PillButton>
              <PillButton pressed={isOriginal} onClick={() => select(true)}>
                {formatMessage(text.originalVersion, {
                  version: formatInteger(locale, original.number),
                })}
              </PillButton>
            </>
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
