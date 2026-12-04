import { Suspense } from 'react';
import { Banner } from '@/components/ui/banner';
import { DescriptionText } from '@/components/ui/description-text';
import { DetailRow } from '@/components/ui/detail-row';
import { PageHeader } from '@/components/ui/page-header';
import { PriorityBadge } from '@/components/ui/priority-badge';
import { GoalTableFallback } from '@/features/goals';
import { getMessages, type Locale } from '@/features/i18n';
import type { Project } from '@/lib/api/get-project';
import { ProjectEditLink } from './project-edit-link';
import { ProjectGoalsGate } from './project-goals-gate';
import { ProjectGoalsSection } from './project-goals-section';
import { ProjectStateActions } from './project-state-actions';

type ProjectDetailsProps = { locale: Locale; project: Project };

export function ProjectDetails({ locale, project }: ProjectDetailsProps) {
  const messages = getMessages(locale);
  const { details: text } = messages.projects;
  const isArchived = project.status === 'archived';
  const priority = messages.priorityOptions[project.priority];

  return (
    <>
      <PageHeader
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
      </PageHeader>
      {isArchived ? <Banner title={text.archivedTitle} description={text.archivedText} /> : null}
      <section aria-labelledby="details-title" className="card p-6">
        <h2 id="details-title" className="section-title">
          {text.detailsTitle}
        </h2>
        <dl className="mt-4 flex flex-col gap-4">
          <DetailRow label={text.description}>
            <DescriptionText text={project.description} emptyText={text.noDescription} />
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
      <Suspense
        fallback={
          <ProjectGoalsSection
            locale={locale}
            projectId={project.id}
            canCreate={!isArchived}
            layout="table"
          >
            <GoalTableFallback inProject />
          </ProjectGoalsSection>
        }
      >
        <ProjectGoalsGate locale={locale} projectId={project.id} isArchived={isArchived} />
      </Suspense>
    </>
  );
}
