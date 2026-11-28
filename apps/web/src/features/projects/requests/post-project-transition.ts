import type { ProjectTransition, ProjectTransitionOutcome } from '../types';

/** Returns failures as values, so `mutateAsync` never rejects. The request has no body. */
export async function postProjectTransition(
  id: string,
  action: ProjectTransition,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ProjectTransitionOutcome> {
  try {
    const response = await fetch(`/api/projects/${encodeURIComponent(id)}/${action}`, {
      method: 'POST',
    });
    if (response.status === 200) return { kind: 'done' };
    if (response.status === 401) {
      const json: unknown = await response.json().catch(() => null);
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return { kind: 'unexpected' };
  } catch {
    return { kind: 'unexpected' };
  }
}
