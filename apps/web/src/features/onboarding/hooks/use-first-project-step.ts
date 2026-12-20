'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/features/i18n';
import type { CreatedProject } from '@/types/project';

export function useFirstProjectStep() {
  const { locale } = useI18n();
  const router = useRouter();

  function handleCreated(project: CreatedProject) {
    router.push(`/${locale}/onboarding/goal?project=${project.id}`);
  }

  return { handleCreated };
}
