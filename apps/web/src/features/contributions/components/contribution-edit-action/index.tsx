'use client';

import { Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatCalendarDate, formatDuration, formatMessage, useI18n } from '@/features/i18n';
import type { Locale } from '@/features/i18n';
import { useEditContribution } from '../../hooks/use-edit-contribution';
import type { ContributionListItem } from '../../types';
import { isEditableContribution } from '../../utils/is-editable-contribution';

/**
 * A row's Edit icon button; nothing for a read-only row or while the owner offers none
 * (CON-AC-18).
 */
export function ContributionEditAction({
  row,
  locale,
}: {
  row: ContributionListItem;
  locale: Locale;
}) {
  const { messages } = useI18n();
  const { open } = useEditContribution();
  if (!open || !isEditableContribution(row)) return null;

  const label = formatMessage(messages.contributions.edit.action, {
    duration: formatDuration(locale, row.durationMinutes),
    date: formatCalendarDate(locale, row.date),
    goal: row.goal.name,
  });

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="text-muted-foreground"
      aria-haspopup="dialog"
      aria-label={label}
      onClick={(event) => open(row, event)}
    >
      <Pencil aria-hidden="true" className="size-4" />
    </Button>
  );
}
