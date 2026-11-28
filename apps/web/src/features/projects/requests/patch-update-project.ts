import type { UpdateProjectOutcome, UpdateProjectValues } from '../types';
import { toUpdateProjectOutcome } from '../utils/to-update-project-outcome';

/** Returns failures as values, so `mutateAsync` never rejects. */
export async function patchUpdateProject(
  id: string,
  values: UpdateProjectValues & { version: number },
  redirectIfEnded: (body: unknown) => boolean,
): Promise<UpdateProjectOutcome> {
  try {
    const response = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const json: unknown = await response.json().catch(() => null);
    if (response.status === 200) return { kind: 'updated' };
    if (response.status === 401) {
      return redirectIfEnded(json) ? { kind: 'session_ended' } : { kind: 'unexpected' };
    }
    return toUpdateProjectOutcome(json);
  } catch {
    return { kind: 'unexpected' };
  }
}
