import type { CreatedProject } from '@/types/project';
import type { CreateProjectOutcome, CreateProjectValues } from '../types';
import { toCreateProjectOutcome } from '../utils/to-create-project-outcome';

function createdProject(body: unknown): CreatedProject | null {
  if (typeof body !== 'object' || body === null) return null;
  const { id, name } = body as Record<string, unknown>;
  return typeof id === 'string' && typeof name === 'string' ? { id, name } : null;
}

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function postCreateProject(
  values: CreateProjectValues,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<CreateProjectOutcome> {
  try {
    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 201) {
      const project = createdProject(json);
      return project ? { kind: 'created', project } : { kind: 'unexpected' };
    }
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toCreateProjectOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
