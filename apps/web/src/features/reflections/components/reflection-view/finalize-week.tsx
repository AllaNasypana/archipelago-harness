'use client';

import { Info, Lock } from 'lucide-react';
import { useId, type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import { useFinalizeWeek } from '../../hooks/use-finalize-week';
import type { FinalizableAnswers, FinalizeReview } from '../../types';
import { focusTitleWhenGone } from '../../utils/focus-title-when-gone';
import { FinalizeDialog } from './finalize-dialog';

type FinalizeWeekProps = {
  week: string;
  review: FinalizeReview | null;
  finalization: FinalizableAnswers;
};

/** The Finalize row of a pending week and its confirmation. */
export function FinalizeWeek({ week, review, finalization }: FinalizeWeekProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.finalize;
  const hintId = useId();
  const { rowState, dialog, open, cancel, confirm, onCloseFocus, buttonRef, cancelRef } =
    useFinalizeWeek({ week, review, finalization });
  const isReady = rowState === 'ready';
  const Icon = isReady ? Lock : Info;

  return (
    <>
      {rowState === 'none' ? null : (
        <section
          ref={focusTitleWhenGone}
          className="card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          aria-label={text.label}
        >
          <p id={hintId} className="hint-line">
            <Icon aria-hidden="true" className="line-icon" />
            <span>{text[rowState]}</span>
          </p>
          <Button
            ref={buttonRef}
            type="button"
            keepFocus
            disabled={!isReady}
            aria-describedby={hintId}
            className="w-full shrink-0 sm:w-auto"
            onClick={open}
          >
            <Lock aria-hidden="true" className="size-4" />
            {text.action}
          </Button>
        </section>
      )}
      <FinalizeDialog
        dialog={dialog}
        cancelRef={cancelRef}
        onCancel={cancel}
        onConfirm={confirm}
        onCloseFocus={onCloseFocus}
      />
    </>
  );
}
