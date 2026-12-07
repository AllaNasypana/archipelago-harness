import type { NextRequest } from 'next/server';
import {
  parseCreateProjectBody,
  parseProjectListQuery,
  toProjectListItem,
} from '@/features/projects/server';
import { countGoals } from '@/lib/api/count-goals';
import { createProject } from '@/lib/api/create-project';
import { bffErrorResponse, isSessionEnded, unexpectedFailure } from '@/lib/api/errors';
import { listProjectPage } from '@/lib/api/list-projects';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { SESSION_MISSING_CODE } from '@/lib/utils/session-ended';

/** The browser body is parsed down to `name`, `description` and `priority`, never forwarded raw. */
export const POST = withSameOrigin(async (request) => {
  try {
    const parsed = parseCreateProjectBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    const result = await createProject(parsed.data);
    return result.ok
      ? Response.json({ id: result.data.id, name: result.data.name }, { status: 201 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});

/**
 * One page of the Projects List (50 rows, `limit` is fixed server-side) with each Goals count. A
 * GET: it may renew the access token but never ends the session or touches a cookie; the client
 * leaves through `session_*` (D-03-41).
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const query = parseProjectListQuery(searchParamsRecord(request.nextUrl.searchParams));
    if (!query.ok) return Response.json(query.error, { status: 400 });

    const [page, counts] = await Promise.all([
      listProjectPage(query.status, query.cursor),
      countGoals(),
    ]);
    if (!page.ok) return bffErrorResponse(page);
    if (!counts.ok) {
      const ended = isSessionEnded(counts) || counts.error.code === SESSION_MISSING_CODE;
      return bffErrorResponse(ended ? counts : unexpectedFailure);
    }
    const goalCounts = new Map(
      counts.data.map(({ projectId, goalCount }) => [projectId, goalCount]),
    );
    return Response.json(
      {
        items: page.data.items.map((project) =>
          toProjectListItem(project, goalCounts.get(project.id) ?? 0),
        ),
        nextCursor: page.data.nextCursor,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
