'use client';

import { Archive, ArchiveRestore, CircleCheck, RotateCcw } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { GOAL_BANNER_ID } from '../../constants';
import { useGoalState } from '../../hooks/use-goal-state';
import { ArchiveGoalDialog } from './archive-goal-dialog';
import { CompleteGoalDialog } from './complete-goal-dialog';

type GoalStateActionsProps = {
  id: string;
  name: string;
  archived: boolean;
  projectArchived: boolean;
  /** Archived together with its Project: restoring the Project restores it, no Restore Goal. */
  archivedWithProject: boolean;
  progress: number;
  canComplete: boolean;
  canReopen: boolean;
  /** The Edit link: it sits between the lifecycle action and Archive. */
  children?: ReactNode;
};

/**
 * Complete or Reopen, then Edit, then Archive (Restore for an archived Goal). Always mounted, so a
 * call survives the re-read.
 */
export function GoalStateActions({
  id,
  name,
  archived,
  projectArchived,
  archivedWithProject,
  progress,
  canComplete,
  canReopen,
  children,
}: GoalStateActionsProps) {
  const { messages } = useI18n();
  const text = messages.goals.details;
  const hasRestore = archived && !archivedWithProject;
  const {
    dialog,
    openDialog,
    closeDialog,
    archive,
    restore,
    complete,
    reopen,
    isBusy,
    busyAction,
    hasDialogError,
    archiveButton,
    completeButton,
    onCloseFocus,
  } = useGoalState({ id, archived, hasRestore, canComplete, canReopen });

  return (
    <>
      {hasRestore ? (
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
      ) : null}
      {canComplete ? (
        <Button ref={completeButton} type="button" onClick={() => openDialog('complete')}>
          <CircleCheck aria-hidden="true" className="size-4" />
          {text.complete}
        </Button>
      ) : null}
      {canReopen ? (
        <Button
          type="button"
          variant="outline"
          keepFocus
          isLoading={busyAction === 'reopen'}
          onClick={() => void reopen()}
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {text.reopen}
        </Button>
      ) : null}
      {children}
      {archived || projectArchived ? null : (
        <Button
          ref={archiveButton}
          type="button"
          variant="outline"
          onClick={() => openDialog('archive')}
        >
          <Archive aria-hidden="true" className="size-4" />
          {text.archive}
        </Button>
      )}
      <ArchiveGoalDialog
        goalId={id}
        name={name}
        open={dialog === 'archive'}
        isBusy={isBusy}
        hasError={hasDialogError}
        onOpenChange={(open) => (open ? openDialog('archive') : closeDialog())}
        onConfirm={() => void archive()}
        onCloseFocus={onCloseFocus}
      />
      <CompleteGoalDialog
        goalId={id}
        name={name}
        progress={progress}
        open={dialog === 'complete'}
        isBusy={isBusy}
        hasError={hasDialogError}
        onOpenChange={(open) => (open ? openDialog('complete') : closeDialog())}
        onConfirm={() => void complete()}
        onCloseFocus={onCloseFocus}
      />
    </>
  );
}
