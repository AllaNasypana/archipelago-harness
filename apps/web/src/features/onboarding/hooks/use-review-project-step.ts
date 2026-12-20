'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import { useEditPage } from '@/hooks/use-edit-page';
import type { Project } from '@/lib/api/get-project';
import { markEntryForReload } from '../utils/mark-entry-for-reload';
import { goalStepHref, projectStepHref } from '../utils/wizard-hrefs';

export function useReviewProjectStep(project: Project) {
  const { locale } = useI18n();
  const router = useRouter();
  const editPage = useEditPage(project.version);

  /** A save makes the entry's values and `version` stale; Back must read them again (D-06-35). */
  function handleSaved() {
    markEntryForReload(projectStepHref(locale, project.id));
    router.push(goalStepHref(locale, project.id));
  }

  return { ...editPage, handleSaved };
}
