import { redirect, RedirectType } from 'next/navigation';
import { resolveLocale } from '@/features/i18n';
import { editReturnTarget } from '../../utils/edit-return-target';
import { requireProject } from '../../utils/require-project';
import { EditProject } from './edit-project';
import { ProjectLoadError } from '../project-load-error';

type EditProjectGateProps = {
  params: Promise<{ locale: string; id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Reads the Project on the server; an Archived one is read-only, so its edit URL becomes its
 * Details.
 */
export async function EditProjectGate({ params, searchParams }: EditProjectGateProps) {
  const locale = await resolveLocale(params);
  const { id } = await params;
  const returnTo = editReturnTarget(locale, id, await searchParams);
  const project = await requireProject(locale, id);
  if (!project) return <ProjectLoadError />;
  if (project.status === 'archived') {
    redirect(`/${locale}/projects/${project.id}`, RedirectType.replace);
  }
  return <EditProject project={project} returnTo={returnTo} />;
}
