'use client';

import { Check } from 'lucide-react';
import { Fragment } from 'react';
import { formatMessage, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import type { WizardStep } from '../../types';
import { stepState } from '../../utils/step-state';

const STEPS = ['project', 'goal', 'weeklyFocus'] as const;

export function WizardProgress({ step }: { step: WizardStep }) {
  const { messages } = useI18n();
  const { progress } = messages.onboarding;

  return (
    <ol aria-label={progress.label} className="flex items-center gap-3 text-sm">
      {STEPS.map((name, index) => {
        const state = stepState(index, step);
        const number = index + 1;
        return (
          <Fragment key={name}>
            {index > 0 ? (
              <li
                aria-hidden="true"
                className={cn('h-px flex-1', state === 'coming' ? 'bg-border' : 'bg-primary')}
              />
            ) : null}
            <li
              aria-current={state === 'current' ? 'step' : undefined}
              className="flex items-center gap-2"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium',
                  state === 'coming' ? 'border border-input' : 'bg-primary text-primary-foreground',
                )}
              >
                {state === 'done' ? <Check className="size-4" /> : number}
              </span>
              <span className={cn(state === 'current' ? 'font-medium' : 'hidden xs:inline')}>
                {progress.steps[name]}
              </span>
              <span className="sr-only">
                {formatMessage(progress.stepStatus, { number, status: progress.status[state] })}
              </span>
            </li>
          </Fragment>
        );
      })}
    </ol>
  );
}
