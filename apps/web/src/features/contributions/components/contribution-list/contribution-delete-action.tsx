'use client';

import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMessage, useI18n } from '@/features/i18n';
import type { Locale } from '@/features/i18n';
import { useDeleteContribution } from '../../hooks/use-delete-contribution';
import type { ContributionListItem } from '../../types';
import { entryMessageValues } from '../../utils/entry-message-values';
import { isEditableContribution } from '../../utils/is-editable-contribution';

/** A row's Delete icon button; nothing for a read-only row (CON-AC-18). */
export function ContributionDeleteAction({
  row,
  locale,
}: {
  row: ContributionListItem;
  locale: Locale;
}) {
  const { messages } = useI18n();
  const { open } = useDeleteContribution();
  if (!isEditableContribution(row)) return null;

  const label = formatMessage(
    messages.contributions.delete.action,
    entryMessageValues(locale, row),
  );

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
      <Trash2 aria-hidden="true" className="size-4" />
    </Button>
  );
}
