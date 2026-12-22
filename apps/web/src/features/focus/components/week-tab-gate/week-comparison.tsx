'use client';

import { PillButton } from '@/components/ui/pill-button';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import { useComparedVersion } from '../../hooks/use-compared-version';
import type { ComparedVersion } from '../../types';
import { WeekTabHeading } from './week-tab-heading';

type WeekComparisonProps = {
  title: string;
  current: ComparedVersion;
  original: ComparedVersion | null;
};

/** The heading with the Current and Original pills and the body of the version chosen (AC-2). */
export function WeekComparison({ title, current, original }: WeekComparisonProps) {
  const { locale, messages } = useI18n();
  const { isOriginal, select } = useComparedVersion();
  const text = messages.focus.comparison;
  const shown = original && isOriginal ? original : current;

  return (
    <>
      <WeekTabHeading
        title={title}
        action={
          original ? (
            <div role="group" aria-label={text.versionGroup} className="flex flex-wrap gap-2">
              <PillButton pressed={!isOriginal} onClick={() => select(false)}>
                {formatMessage(messages.focus.plan.versionCurrent, {
                  version: formatInteger(locale, current.number),
                })}
              </PillButton>
              <PillButton pressed={isOriginal} onClick={() => select(true)}>
                {formatMessage(text.original, { version: formatInteger(locale, original.number) })}
              </PillButton>
            </div>
          ) : undefined
        }
      />
      {shown.body}
    </>
  );
}
