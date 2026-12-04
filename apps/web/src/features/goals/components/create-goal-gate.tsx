import type { JSX } from 'react';
import { Banner } from '@/components/ui/banner';
import { PageHeader } from '@/components/ui/page-header';
import { getMessages, resolveLocale } from '@/features/i18n';
import { resolveCreateGoalOrigin } from '../utils/create-goal-origin';
import { requireActiveProjects } from '../utils/require-active-projects';
import { CreateGoalForm } from './create-goal-form';
import { CreateGoalLoadError } from './create-goal-load-error';
import { CreateGoalNoProjects } from './create-goal-no-projects';

type CreateGoalGateProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/** Reads the Active Projects on the server, so the client gets no token and no extra data (ADR-019). */
export async function CreateGoalGate({
  params,
  searchParams,
}: CreateGoalGateProps): Promise<JSX.Element> {
  const locale = await resolveLocale(params);
  const messages = getMessages(locale);
  const { create: text } = messages.goals;
  const projects = await requireActiveProjects(locale);
  const goalsHeader = (
    <PageHeader
      backHref={`/${locale}/goals`}
      backLabel={messages.appShell.nav.goals}
      title={text.heading}
      subtitle={text.subtitle}
    />
  );
  if (!projects) {
    return (
      <>
        {goalsHeader}
        <CreateGoalLoadError />
      </>
    );
  }
  if (projects.length === 0) {
    return (
      <>
        {goalsHeader}
        <CreateGoalNoProjects locale={locale} />
      </>
    );
  }

  const origin = resolveCreateGoalOrigin(locale, projects, await searchParams);
  const initialProjectId = origin.kind === 'project' ? origin.project.id : undefined;
  return (
    <>
      <PageHeader
        backHref={origin.href}
        backLabel={origin.kind === 'project' ? origin.project.name : messages.appShell.nav.goals}
        title={text.heading}
        subtitle={text.subtitle}
      />
      <div className="form-column">
        {origin.kind === 'unavailable' ? (
          <Banner
            tone="warning"
            title={text.unavailable.title}
            description={text.unavailable.text}
          />
        ) : null}
        <div className="card form-card">
          {/* Next.js keeps this page across a `?projectId=` change (02-guides/preserving-ui-state.md); a new key restarts the form. */}
          <CreateGoalForm
            key={initialProjectId ?? ''}
            projects={projects}
            initialProjectId={initialProjectId}
            returnHref={origin.href}
          />
        </div>
      </div>
    </>
  );
}
