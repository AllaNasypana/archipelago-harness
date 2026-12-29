import { parseFinalizeWeekBody } from '@/features/reflections/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { finalizeWeek } from '@/lib/api/finalize-week';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ week: string }> };

/** Finalize Week. The browser body is parsed down to the two versions of the confirmation. */
export const POST = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseFinalizeWeekBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { week } = await context.params;
    const result = await finalizeWeek(week, parsed.data);
    return result.ok ? new Response(null, { status: 204 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
