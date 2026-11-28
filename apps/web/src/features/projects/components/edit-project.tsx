'use client';

import { Banner } from '@/components/ui/banner';
import { useI18n } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { useEditProject } from '../hooks/use-edit-project';
import type { EditReturnTarget } from '../types';
import { EditProjectForm } from './edit-project-form';
import { ProjectPageHeader } from './project-page-header';

type EditProjectProps = { project: Project; returnTo: EditReturnTarget };

export function EditProject({ project, returnTo }: EditProjectProps) {
  const { messages } = useI18n();
  const { edit: text } = messages.projects;
  const { isStale, onStale, onSubmitStart } = useEditProject(project.version);

  return (
    <>
      <ProjectPageHeader
        backHref={returnTo.href}
        backLabel={returnTo.toList ? messages.appShell.nav.projects : project.name}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className="flex w-full max-w-3xl flex-col gap-6">
        {isStale ? (
          <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
        ) : null}
        <div className="card p-6 sm:p-8">
          <EditProjectForm
            key={project.version}
            project={project}
            returnHref={returnTo.href}
            isStale={isStale}
            onStale={onStale}
            onSubmitStart={onSubmitStart}
          />
        </div>
      </div>
    </>
  );
}
