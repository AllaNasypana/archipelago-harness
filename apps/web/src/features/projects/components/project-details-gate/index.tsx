import type { ReactElement } from 'react';
import { preloadGoals } from '@/features/goals';
import { resolveLocale } from '@/features/i18n';
import { requireProject } from '../../utils/require-project';
import { ProjectDetails } from './project-details';
import { ProjectLoadError } from '../project-load-error';

type ProjectDetailsGateProps = { params: Promise<{ locale: string; id: string }> };

/** Reads the Project on the server, so the client gets no token and no extra data. */
export async function ProjectDetailsGate({
  params,
}: ProjectDetailsGateProps): Promise<ReactElement> {
  const locale = await resolveLocale(params);
  const { id } = await params;
  preloadGoals({ view: 'all', projectId: id });
  const project = await requireProject(locale, id);
  return project ? <ProjectDetails locale={locale} project={project} /> : <ProjectLoadError />;
}
