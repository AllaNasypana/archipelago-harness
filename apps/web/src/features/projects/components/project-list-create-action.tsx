import { Plus } from 'lucide-react';
import type { ReactElement } from 'react';
import { ButtonLink } from '@/components/ui/button-link';
import { getMessages, type Locale } from '@/features/i18n';
import { projectListFilterSchema } from '../schemas/project-list-filter-schema';
import { requireProjects } from '../utils/require-projects';

type ProjectListCreateActionProps = {
  locale: Locale;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Create Project for the header; an empty Active or All view carries its own Create instead (C2). */
export async function ProjectListCreateAction({
  locale,
  searchParams,
}: ProjectListCreateActionProps): Promise<ReactElement | null> {
  const { status } = projectListFilterSchema.parse(await searchParams);
  const projects = await requireProjects(locale, status);
  if (projects?.length === 0 && status !== 'archived') return null;

  return (
    <ButtonLink href={`/${locale}/projects/create`} className="w-full sm:w-auto">
      <Plus aria-hidden="true" className="size-4" />
      {getMessages(locale).projects.list.create}
    </ButtonLink>
  );
}
