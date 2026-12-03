import { parseCreateGoalBody } from '@/features/goals/server';
import { createGoal } from '@/lib/api/create-goal';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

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
