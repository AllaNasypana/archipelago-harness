'use client';

import type { ReactElement } from 'react';
import { PillButton } from '@/components/ui/pill-button';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';

type VersionPillsProps = {
  current: number;
  original: number;
  isOriginal: boolean;
  onSelect: (isOriginal: boolean) => void;
};

/** The choice between the Current and the Original version of a plan, by their numbers. */
export function VersionPills({
  current,
  original,
  isOriginal,
  onSelect,
}: VersionPillsProps): ReactElement {
  const { locale, messages } = useI18n();
  const text = messages.dashboard.comparison;

  return (
    <>
      <PillButton pressed={!isOriginal} onClick={() => onSelect(false)}>
        {formatMessage(text.currentVersion, { version: formatInteger(locale, current) })}
      </PillButton>
      <PillButton pressed={isOriginal} onClick={() => onSelect(true)}>
        {formatMessage(text.originalVersion, { version: formatInteger(locale, original) })}
      </PillButton>
    </>
  );
}
