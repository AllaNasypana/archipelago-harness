'use client';

import { Info, Lock, RotateCw } from 'lucide-react';
import { useId, type ReactElement } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/features/i18n';
import type { UseFinalizeWeek } from '../../types';
import { focusTitleWhenGone } from '../../utils/focus-title-when-gone';
import { FinalizeDialog } from './finalize-dialog';
import { FinalizeOutcomeBanner } from './finalize-outcome-banner';

type FinalizeWeekProps = { finalize: UseFinalizeWeek };

/** The Finalize row of a pending week, its confirmation and the banner of its outcome. */
export function FinalizeWeek({ finalize }: FinalizeWeekProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.finalize;
  const hintId = useId();
  const {
    rowState,
    dialog,
    open,
    cancel,
    confirm,
    retry,
    onCloseFocus,
    buttonRef,
    banner,
    slot,
    isRetrying,
  } = finalize;
  const isRetry = rowState === 'retry' || rowState === 'retrying';
  const isEnabled = rowState === 'ready' || rowState === 'retry';
  const Icon = isEnabled || isRetrying ? Lock : Info;
  const ActionIcon = isRetry ? RotateCw : Lock;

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
            <span>{text[isRetry ? 'ready' : rowState]}</span>
          </p>
          <Button
            ref={buttonRef}
            type="button"
            keepFocus
            isLoading={isRetrying}
            disabled={!isEnabled}
            aria-describedby={hintId}
            className="w-full shrink-0 sm:w-auto"
            onClick={rowState === 'retry' ? retry : open}
          >
            <ActionIcon aria-hidden="true" className="size-4" />
            {isRetry ? text.retry : text.action}
          </Button>
        </section>
      )}
      <p role="status" className="sr-only">
        {isRetrying ? text.dialog.finalizing : null}
      </p>
      {banner && slot
        ? createPortal(<FinalizeOutcomeBanner key={banner} banner={banner} />, slot)
        : null}
      <FinalizeDialog
        dialog={dialog}
        onCancel={cancel}
        onConfirm={confirm}
        onCloseFocus={onCloseFocus}
      />
    </>
  );
}
