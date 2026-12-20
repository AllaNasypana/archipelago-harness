import { parseAffectedWeeks } from '@/lib/utils/parse-affected-weeks';
import type { ImpactReadOutcome } from '@/types/impact-read';
import type { ProjectArchiveImpact } from '../types';

function toImpact(body: unknown): ProjectArchiveImpact | null {
  if (typeof body !== 'object' || body === null) return null;
  const { goalCount, weeks } = body as Record<string, unknown>;
  if (typeof goalCount !== 'number' || !Number.isInteger(goalCount) || goalCount < 0) return null;
  const parsed = parseAffectedWeeks(weeks);
  return parsed ? { goalCount, weeks: parsed } : null;
}

/**
 * The Goals an Archive takes along and the Weeks whose plans will need a review, from the
 * same-origin BFF; the failure is a value, so a query function can read it and never rejects.
 */
export async function getProjectArchiveImpact(
  projectId: string,
  redirectIfEnded: (body: unknown) => boolean,
): Promise<ImpactReadOutcome<ProjectArchiveImpact>> {
  try {
    const response = await fetch(
      `/api/focus/impact/project-archive/${encodeURIComponent(projectId)}`,
    );
    const body: unknown = await response.json().catch(() => null);
    if (response.status === 200) {
      const impact = toImpact(body);
      return impact ? { kind: 'impact', impact } : { kind: 'failed' };
    }
    if (response.status === 401 && redirectIfEnded(body)) return { kind: 'session_ended' };
    return { kind: 'failed' };
  } catch {
    return { kind: 'failed' };
  }
}
