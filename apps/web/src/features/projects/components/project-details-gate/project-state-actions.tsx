'use client';

import { Archive, ArchiveRestore } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useProjectState } from '../../hooks/use-project-state';
import { ArchiveProjectDialog } from './archive-project-dialog';

type ProjectStateActionsProps = { id: string; name: string; status: 'active' | 'archived' };

/**
 * Archive for an Active Project, Restore for an Archived one. Always mounted, so the state
 * survives the change.
 */
export function ProjectStateActions({ id, name, status }: ProjectStateActionsProps) {
  const { messages } = useI18n();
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
  } = useProjectState({ id, status });

  return (
    <>
      {status === 'active' ? (
        <Button ref={archiveButton} type="button" variant="outline" onClick={openDialog}>
          <Archive aria-hidden="true" className="size-4" />
          {messages.projects.details.archive}
        </Button>
      ) : (
        <Button type="button" keepFocus isLoading={isBusy} onClick={() => void restore()}>
          <ArchiveRestore aria-hidden="true" className="size-4" />
          {messages.projects.details.restore}
        </Button>
      )}
      <ArchiveProjectDialog
        projectId={id}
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
