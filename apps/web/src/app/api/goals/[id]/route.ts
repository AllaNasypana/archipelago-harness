import { parseUpdateGoalBody } from '@/features/goals/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { updateGoal } from '@/lib/api/update-goal';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ id: string }> };

/** The browser body is parsed down to `name`, `description`, `priority`, `deadline` and `version`, never forwarded raw. */
export const PATCH = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseUpdateGoalBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { id } = await context.params;
    const result = await updateGoal(id, parsed.data);
    return result.ok
      ? Response.json({ id: result.data.id }, { status: 200 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
