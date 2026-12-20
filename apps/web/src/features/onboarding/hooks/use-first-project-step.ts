'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import type { CreatedProject } from '@/types/project';
import { goalStepHref, projectStepHref } from '../utils/wizard-hrefs';
import { markEntryForReload } from '../utils/mark-entry-for-reload';

export function useFirstProjectStep() {
  const { locale } = useI18n();
  const router = useRouter();

  /** Back from step 2 must reopen this step as the saved Project, not the empty form (D-06-35). */
  function handleCreated(project: CreatedProject) {
    markEntryForReload(projectStepHref(locale, project.id));
    router.push(goalStepHref(locale, project.id));
  }

  return { handleCreated };
}
