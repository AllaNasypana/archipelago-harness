import { restoreProject } from '@/lib/api/restore-project';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ id: string }> };

/** The browser body is never read or forwarded. */
export const POST = withSameOrigin(async (_request, context?: RouteContext) => {
  try {
    if (!context) return bffErrorResponse(unexpectedFailure);
    const { id } = await context.params;
    const result = await restoreProject(id);
    return result.ok
      ? Response.json({ id: result.data.id }, { status: 200 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
