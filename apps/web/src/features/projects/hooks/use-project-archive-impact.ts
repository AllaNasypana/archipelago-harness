'use client';

import { useI18n } from '@/features/i18n';
import { useImpactRead } from '@/hooks/use-impact-read';
import { PROJECT_ARCHIVE_IMPACT_QUERY_KEY } from '../constants';
import { getProjectArchiveImpact } from '../requests/get-project-archive-impact';
import type { UseProjectArchiveImpact } from '../types';
import { projectArchiveImpactLines } from '../utils/project-archive-impact-lines';

/** The Goals and Weeks an Archive affects, read on every opening of its confirmation. */
export function useProjectArchiveImpact({
  projectId,
  isOpen,
}: {
  projectId: string;
  isOpen: boolean;
}): UseProjectArchiveImpact {
  const { locale, messages } = useI18n();
  const { state, impact, ...rest } = useImpactRead({
    queryKey: [...PROJECT_ARCHIVE_IMPACT_QUERY_KEY, projectId],
    read: (redirectIfEnded) => getProjectArchiveImpact(projectId, redirectIfEnded),
    isOpen,
  });
  const lines = impact
    ? projectArchiveImpactLines(locale, messages, impact)
    : { goalsLine: null, weeksLine: null };

  return { state, ...lines, ...rest };
}
