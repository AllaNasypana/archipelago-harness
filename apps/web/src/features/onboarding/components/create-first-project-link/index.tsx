import { ArrowRight } from 'lucide-react';
import type { JSX } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import type { WizardQuery } from '../../types';
import { projectStepHref } from '../../utils/wizard-hrefs';
import { wizardGoalParam, wizardProjectParam } from '../../utils/wizard-project-param';

/** Carries the `project` and `goal` of Welcome's URL, so a reopened step 1 edits that Project and
 * step 2 that Goal (AC-5, AC-7). */
export async function CreateFirstProjectLink({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: Promise<WizardQuery>;
}): Promise<JSX.Element> {
  const query = await searchParams;
  const project = wizardProjectParam(query);
  const goal = wizardGoalParam(query);

  return (
    <ButtonLink
      href={projectStepHref(
        locale,
        project.kind === 'id' ? project.id : undefined,
        goal.kind === 'id' ? goal.id : undefined,
      )}
    >
      {getMessages(locale).auth.welcome.createFirstProject}
      <ArrowRight aria-hidden="true" className="size-4" />
    </ButtonLink>
  );
}
