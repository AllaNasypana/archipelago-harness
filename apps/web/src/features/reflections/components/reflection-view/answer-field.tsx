'use client';

import { useId, type ReactElement } from 'react';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { ANSWER_MAX } from '../../constants';
import { cleanTextarea } from '../../utils/answer-text';
import { focusTitleWhenGone } from '../../utils/focus-title-when-gone';

type AnswerFieldProps = {
  label: string;
  value: string;
  isReadOnly: boolean;
  onChange: (text: string) => void;
  onBlur: () => void;
};

/** One answer with its count; at the limit the field takes no more and the count says so. */
export function AnswerField({
  label,
  value,
  isReadOnly,
  onChange,
  onBlur,
}: AnswerFieldProps): ReactElement {
  const { locale, messages } = useI18n();
  const countId = useId();
  const isFull = value.length >= ANSWER_MAX;

  return (
    <div ref={focusTitleWhenGone} className="field-group">
      <Field label={label} describedBy={countId}>
        {(control) => (
          <Textarea
            {...control}
            rows={3}
            maxLength={ANSWER_MAX}
            value={value}
            readOnly={isReadOnly}
            onChange={(event) => onChange(cleanTextarea(event.currentTarget))}
            onBlur={onBlur}
          />
        )}
      </Field>
      <p
        id={countId}
        className={cn('numeric field-counter', isFull && 'font-medium text-foreground')}
      >
        {formatMessage(messages.fields.descriptionCounter, {
          count: formatInteger(locale, value.length),
          max: formatInteger(locale, ANSWER_MAX),
        })}
        <span role="status">
          {isFull ? ` · ${messages.reflections.week.answers.limitReached}` : null}
        </span>
      </p>
    </div>
  );
}
