import { Target } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { getMessages, type Locale } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { DetailRow } from './detail-row';
import { PriorityBadge } from './priority-badge';
import { ProjectEditLink } from './project-edit-link';
import { ProjectPageHeader } from './project-page-header';
import { ProjectStateActions } from './project-state-actions';
import { StateBlock } from '@/components/ui/state-block';

type ProjectDetailsProps = { locale: Locale; project: Project };

export function ProjectDetails({ locale, project }: ProjectDetailsProps) {
  const messages = getMessages(locale);
  const { details: text, form } = messages.projects;
  const isArchived = project.status === 'archived';
  const priority = form.priorityOptions[project.priority];

  return (
    <>
      <ProjectPageHeader
        backHref={`/${locale}/projects`}
        backLabel={messages.appShell.nav.projects}
        title={project.name}
        actions={
          <div className="flex flex-wrap gap-2">
            {isArchived ? null : <ProjectEditLink locale={locale} id={project.id} />}
            <ProjectStateActions id={project.id} name={project.name} status={project.status} />
          </div>
        }
      >
        <PriorityBadge priority={project.priority} />
        {isArchived ? <span className="badge badge-neutral">{text.statusArchived}</span> : null}
      </ProjectPageHeader>
      {isArchived ? <Banner title={text.archivedTitle} description={text.archivedText} /> : null}
      <section aria-labelledby="details-title" className="card p-6">
        <h2 id="details-title" className="section-title">
          {text.detailsTitle}
        </h2>
        <dl className="mt-4 flex flex-col gap-4">
          <DetailRow label={text.description}>
            {project.description === null ? (
              <p className="text-muted-foreground">{text.noDescription}</p>
            ) : (
              <p className="max-w-2xl whitespace-pre-line break-words">{project.description}</p>
            )}
          </DetailRow>
          <DetailRow label={text.priority}>{`${priority.label} · ${priority.hint}`}</DetailRow>
          <DetailRow label={text.status}>
            {isArchived ? (
              <span className="badge badge-neutral">{text.statusArchived}</span>
            ) : (
              <span className="badge badge-success">{text.statusActive}</span>
            )}
          </DetailRow>
        </dl>
      </section>
      <section aria-labelledby="goals-title" className="card p-6">
        <h2 id="goals-title" className="section-title">
          {text.goalsTitle}
        </h2>
        <StateBlock
          inline
          icon={Target}
          tone="bg-muted text-muted-foreground"
          title={text.goalsEmptyTitle}
          text={text.goalsEmptyText}
        />
      </section>
    </>
  );
}
