import { Clock } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { StateBlock } from '@/components/ui/state-block';
import { addContributionHref } from '@/features/contributions';
import { getMessages, type Locale } from '@/features/i18n';
import type { NextStepView } from '../../types';
import { NextStepLink } from './next-step-link';

type EmptyDashboardProps = { locale: Locale; view: NextStepView; canAddContribution: boolean };

/** The one block that stands for the sections of a week with neither a plan nor time. */
export function EmptyDashboard({
  locale,
  view,
  canAddContribution,
}: EmptyDashboardProps): ReactElement {
  const { contributions } = getMessages(locale);
  const { icon, title, text, link } = view;

  return (
    <StateBlock
      icon={icon}
      tone="bg-muted text-muted-foreground"
      title={title}
      text={text}
      action={
        <div className="flex flex-col justify-center gap-3 sm:flex-row">
          <NextStepLink link={link} />
          {canAddContribution ? (
            <ButtonLink href={addContributionHref(locale)} variant="outline">
              <Clock aria-hidden="true" className="size-4" />
              {contributions.add.action}
            </ButtonLink>
          ) : null}
        </div>
      }
    />
  );
}
