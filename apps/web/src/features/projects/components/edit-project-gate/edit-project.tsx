'use client';

import { Banner } from '@/components/ui/banner';
import { useI18n } from '@/features/i18n';
import { useEditPage } from '@/hooks/use-edit-page';
import type { Project } from '@/lib/api/get-project';
import type { EditReturnTarget } from '../../types';
import { EditProjectForm } from '../edit-project-form';
import { PageHeader } from '@/components/ui/page-header';

type EditProjectProps = { project: Project; returnTo: EditReturnTarget };

export function EditProject({ project, returnTo }: EditProjectProps) {
  const { messages } = useI18n();
  const { edit: text } = messages.projects;
  const { isStale, onStale, onSubmitStart, focus } = useEditPage(project.version);

  return (
    <>
      <PageHeader
        backHref={returnTo.href}
        backLabel={returnTo.toList ? messages.appShell.nav.projects : project.name}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className="form-column">
        {isStale ? (
          <Banner tone="warning" title={text.stale.title} description={text.stale.text} />
        ) : null}
        <div className="card p-6 sm:p-8" {...focus}>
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
