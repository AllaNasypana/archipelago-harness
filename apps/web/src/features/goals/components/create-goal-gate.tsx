import type { JSX } from 'react';
import { resolveLocale } from '@/features/i18n';
import { requireActiveProjects } from '../utils/require-active-projects';
import { CreateGoalForm } from './create-goal-form';
import { CreateGoalLoadError } from './create-goal-load-error';

type CreateGoalGateProps = { params: Promise<{ locale: string }> };

/** Reads the Active Projects on the server, so the client gets no token and no extra data (ADR-019). */
export async function CreateGoalGate({ params }: CreateGoalGateProps): Promise<JSX.Element> {
  const locale = await resolveLocale(params);
  const projects = await requireActiveProjects(locale);
  if (!projects) return <CreateGoalLoadError />;
  return (
    <div className="card form-card">
      <CreateGoalForm projects={projects} />
    </div>
  );
}
