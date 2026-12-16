import { parseConfirmPlanBody, parseSavePlanBody } from '@/features/focus/server';
import { confirmWeeklyPlan } from '@/lib/api/confirm-weekly-plan';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { saveWeeklyPlan } from '@/lib/api/save-weekly-plan';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ week: string }> };

/** The browser body is parsed down to `version` and `goals`; the page re-reads the plan itself. */
export const POST = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseConfirmPlanBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { week } = await context.params;
    const result = await confirmWeeklyPlan(week, parsed.data);
    return result.ok ? new Response(null, { status: 201 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});

/** The saved plan is not returned: the page re-reads it itself. */
export const PUT = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseSavePlanBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { week } = await context.params;
    const result = await saveWeeklyPlan(week, parsed.data);
    return result.ok ? new Response(null, { status: 200 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
