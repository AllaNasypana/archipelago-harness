'use client';

import { ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatMessage, useI18n } from '@/features/i18n';
import { useRestoreContribution } from '../../hooks/use-restore-contribution';
import type { ContributionListItem, RestoreTarget } from '../../types';

/** A row's Restore Goal / Restore Project button; it runs at once, with no confirmation (D-02-22). */
export function ContributionRestoreAction({
  row,
  target,
}: {
  row: ContributionListItem;
  target: RestoreTarget;
}) {
  const { messages } = useI18n();
  const { restore, pending } = useRestoreContribution();
  const text = messages.contributions.list.restriction;
  const isGoal = target === 'goal';
  const label = isGoal
    ? formatMessage(text.restoreGoalLabel, { goal: row.goal.name })
    : formatMessage(text.restoreProjectLabel, { project: row.project.name });

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="whitespace-nowrap"
      aria-label={label}
      isLoading={pending?.rowId === row.id && pending.target === target}
      disabled={pending !== null}
      keepFocus
      onClick={(event) => {
        if (pending === null) restore(row, target, event);
      }}
    >
      <ArchiveRestore aria-hidden="true" className="size-4" />
      {isGoal ? text.restoreGoal : text.restoreProject}
    </Button>
  );
}
