import type { NextRequest } from 'next/server';
import {
  normalizeGoalFilters,
  parseCreateGoalBody,
  parseGoalListQuery,
  toGoalListItem,
} from '@/features/goals/server';
import { createGoal } from '@/lib/api/create-goal';
import { bffErrorResponse, isSessionEnded, unexpectedFailure } from '@/lib/api/errors';
import { listGoalPage } from '@/lib/api/list-goals';
import { listProjects } from '@/lib/api/list-projects';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { SESSION_MISSING_CODE } from '@/lib/utils/session-ended';

/** The browser body is parsed down to the five known keys, never forwarded raw. */
export const POST = withSameOrigin(async (request) => {
  try {
    const parsed = parseCreateGoalBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    const result = await createGoal(parsed.data);
    return result.ok
      ? Response.json(
          { id: result.data.id, projectId: result.data.projectId, name: result.data.name },
          { status: 201 },
        )
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});

/**
 * One page of the Goals List (50 rows, `limit` is fixed server-side). A GET: it may renew the access
 * token but never ends the session or touches a cookie; the client leaves through `session_*` (D-03-41).
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const query = parseGoalListQuery(searchParamsRecord(request.nextUrl.searchParams));
    if (!query.ok) return Response.json(query.error, { status: 400 });

    let { filters } = query;
    if (filters.projectId) {
      const projects = await listProjects('all');
      if (!projects.ok) {
        const ended = isSessionEnded(projects) || projects.error.code === SESSION_MISSING_CODE;
        return bffErrorResponse(ended ? projects : unexpectedFailure);
      }
      filters = normalizeGoalFilters(filters, projects.data);
    }

    const result = await listGoalPage(filters, query.cursor);
    if (!result.ok) return bffErrorResponse(result);
    return Response.json(
      { items: result.data.items.map(toGoalListItem), nextCursor: result.data.nextCursor },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
