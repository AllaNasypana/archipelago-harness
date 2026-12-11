'use client';

import { Check, Circle } from 'lucide-react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import type { PasswordChecks } from '../../types';

type PasswordChecklistProps = { id: string; checks: PasswordChecks };

const RULES = [
  ['length', 'ruleLength'],
  ['uppercase', 'ruleUppercase'],
  ['lowercase', 'ruleLowercase'],
  ['digit', 'ruleDigit'],
  ['special', 'ruleSpecial'],
] as const;

export function PasswordChecklist({ id, checks }: PasswordChecklistProps) {
  const { messages } = useI18n();
  const { register: texts } = messages.auth;

  return (
    <ul id={id} aria-label={texts.checklistLabel} className="flex flex-col gap-1.5 text-sm">
      {RULES.map(([rule, textKey]) => {
        const isMet = checks[rule];
        const Icon = isMet ? Check : Circle;
        return (
          <li
            key={rule}
            className={cn(
              'flex items-center gap-2',
              isMet ? 'text-foreground' : 'text-muted-foreground',
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn('size-4 shrink-0', isMet ? 'text-success' : 'text-muted-foreground')}
            />
            {texts[textKey]}
            <span className="sr-only">{isMet ? texts.ruleMet : texts.ruleNotMet}</span>
          </li>
        );
      })}
    </ul>
  );
}
