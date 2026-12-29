'use client';

import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import type { ReactElement, RefObject } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import type { AutosaveStatus } from '../../types';
import { RetrySave } from './retry-save';

type SaveStatusProps = {
  status: AutosaveStatus;
  isRetrying: boolean;
  onRetry: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
};

/** The state of the save beside the section heading, with Retry after a failure. */
export function SaveStatus({
  status,
  isRetrying,
  onRetry,
  headingRef,
}: SaveStatusProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.answers;
  const isSaving = status === 'waiting' || status === 'saving';

  return (
    <div className="inline-row text-sm">
      {/* Always mounted, so a change of state is announced; Retry stays outside it. */}
      <p
        role="status"
        className={cn(
          'inline-row',
          isSaving && 'text-muted-foreground',
          status === 'failed' && 'text-destructive',
        )}
      >
        {isSaving ? (
          <>
            <LoaderCircle aria-hidden="true" className="size-4 animate-spin" />
            {text.saving}
          </>
        ) : null}
        {status === 'saved' ? (
          <>
            <CircleCheck aria-hidden="true" className="size-4 text-success" />
            {text.saved}
          </>
        ) : null}
        {status === 'failed' ? (
          <>
            <CircleAlert aria-hidden="true" className="size-4" />
            {text.saveFailed}
          </>
        ) : null}
      </p>
      {status === 'failed' || isRetrying ? (
        <RetrySave isRetrying={isRetrying} onRetry={onRetry} headingRef={headingRef} />
      ) : null}
    </div>
  );
}
