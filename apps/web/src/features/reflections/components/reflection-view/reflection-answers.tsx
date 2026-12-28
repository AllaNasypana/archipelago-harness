'use client';

import type { ReactElement } from 'react';
import { Banner } from '@/components/ui/banner';
import { useI18n } from '@/features/i18n';
import { ANSWER_FIELDS, YOUR_REFLECTION_TITLE_ID } from '../../constants';
import { useYourReflection } from '../../hooks/use-your-reflection';
import type { FinalizeReview } from '../../types';
import { focusTitleWhenGone } from '../../utils/focus-title-when-gone';
import { ReflectionLoadError } from '../reflection-load-error';
import { AnswerField } from './answer-field';
import { DraftConflict } from './draft-conflict';
import { FinalAnswer } from './final-answer';
import { FinalizeWeek } from './finalize-week';
import { SaveStatus } from './save-status';

type ReflectionAnswersProps = { week: string; review: FinalizeReview | null };

/** The Your Reflection card of one opening of a week, and Finalize Week after it. */
export function ReflectionAnswers({ week, review }: ReflectionAnswersProps): ReactElement {
  const { messages } = useI18n();
  const text = messages.reflections.week.answers;
  const {
    isShown,
    isText,
    finalize,
    status: saveState,
    isRetrying,
    answers,
    loadError,
    change,
    flush,
    retry,
    loadLatest,
    headingRef,
  } = useYourReflection({ week, review });
  const { isRetrying: isFinalizeRetrying } = finalize;
  const isLocked = saveState === 'locked';
  const isInConflict = saveState === 'conflict';

  return (
    <>
      {isShown ? (
        <section
          ref={focusTitleWhenGone}
          className="card section-card"
          aria-labelledby={YOUR_REFLECTION_TITLE_ID}
        >
          <div className="section-heading-row">
            <h2
              ref={headingRef}
              id={YOUR_REFLECTION_TITLE_ID}
              tabIndex={-1}
              className="section-title focus-ring rounded-sm"
            >
              {text.title}
            </h2>
            {isText ? null : (
              <SaveStatus
                status={saveState}
                isRetrying={isRetrying}
                onRetry={retry}
                headingRef={headingRef}
              />
            )}
          </div>
          {isLocked ? (
            <Banner
              tone="warning"
              title={text.finalizedTitle}
              description={text.finalizedDescription}
            />
          ) : isText ? null : (
            <p className="text-sm text-muted-foreground">{text.description}</p>
          )}
          {isInConflict ? <DraftConflict onLoad={loadLatest} headingRef={headingRef} /> : null}
          {answers ? (
            ANSWER_FIELDS.map((field) =>
              isText ? (
                <FinalAnswer key={field} label={text[field]} value={answers[field]} />
              ) : (
                <AnswerField
                  key={field}
                  label={text[field]}
                  value={answers[field]}
                  isReadOnly={isLocked || isInConflict || isFinalizeRetrying}
                  onChange={(value) => change(field, value)}
                  onBlur={flush}
                />
              ),
            )
          ) : loadError ? (
            <ReflectionLoadError inline title={text.loadErrorTitle} {...loadError} />
          ) : (
            <div role="status" className="flex flex-col gap-4">
              <span className="sr-only">{messages.common.loading}</span>
              {ANSWER_FIELDS.map((field) => (
                <span key={field} className="skeleton h-24" />
              ))}
            </div>
          )}
        </section>
      ) : null}
      <FinalizeWeek finalize={finalize} />
    </>
  );
}
