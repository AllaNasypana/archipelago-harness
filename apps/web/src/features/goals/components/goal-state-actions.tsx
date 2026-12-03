'use client';

import { Archive, ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { GOAL_BANNER_ID } from '../constants';
import { useGoalState } from '../hooks/use-goal-state';
import { ArchiveGoalDialog } from './archive-goal-dialog';

type GoalStateActionsProps = {
  id: string;
  name: string;
  archived: boolean;
  projectArchived: boolean;
};

/** Archive for a Goal that can be archived, Restore for an archived one. Always mounted, so a call survives the re-read. */
export function GoalStateActions({ id, name, archived, projectArchived }: GoalStateActionsProps) {
  const { messages } = useI18n();
  const text = messages.goals.details;
  const {
    dialogOpen,
    openDialog,
    closeDialog,
    archive,
    restore,
    isBusy,
    hasArchiveError,
    archiveButton,
    onCloseFocus,
  } = useGoalState({ id, archived });

  return (
    <>
      {archived ? (
        <Button
          type="button"
          keepFocus
          disabled={projectArchived}
          isLoading={isBusy}
          aria-describedby={projectArchived ? GOAL_BANNER_ID : undefined}
          onClick={() => {
            if (!projectArchived) void restore();
          }}
        >
          <ArchiveRestore aria-hidden="true" className="size-4" />
          {text.restore}
        </Button>
      ) : projectArchived ? null : (
        <Button ref={archiveButton} type="button" variant="outline" onClick={openDialog}>
          <Archive aria-hidden="true" className="size-4" />
          {text.archive}
        </Button>
      )}
      <ArchiveGoalDialog
        name={name}
        open={dialogOpen}
        isBusy={isBusy}
        hasError={hasArchiveError}
        onOpenChange={(open) => (open ? openDialog() : closeDialog())}
        onConfirm={() => void archive()}
        onCloseFocus={onCloseFocus}
      />
    </>
  );
}
