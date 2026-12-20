import { ArrowRight } from 'lucide-react';
import type { JSX } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import type { WizardQuery } from '../../types';
import { projectStepHref } from '../../utils/wizard-hrefs';
import { wizardProjectParam } from '../../utils/wizard-project-param';

/** Carries the `project` of Welcome's URL, so a reopened step 1 edits that Project (AC-5). */
export async function CreateFirstProjectLink({
  locale,
  searchParams,
}: {
  locale: Locale;
  searchParams: Promise<WizardQuery>;
}): Promise<JSX.Element> {
  const param = wizardProjectParam(await searchParams);

  return (
    <ButtonLink href={projectStepHref(locale, param.kind === 'id' ? param.id : undefined)}>
      {getMessages(locale).auth.welcome.createFirstProject}
      <ArrowRight aria-hidden="true" className="size-4" />
    </ButtonLink>
  );
}
