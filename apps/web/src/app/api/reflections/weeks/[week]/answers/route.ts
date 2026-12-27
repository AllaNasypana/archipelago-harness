import { parseSaveAnswersBody } from '@/features/reflections/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getWeekAnswers } from '@/lib/api/get-week-answers';
import { saveWeekAnswers } from '@/lib/api/save-week-answers';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ week: string }> };

/**
 * The saved answers of a week. A GET: it may renew the access token but never ends the session or
 * touches a cookie; the client leaves through `session_*`.
 */
export async function GET(_request: Request, { params }: RouteContext): Promise<Response> {
  try {
    const { week } = await params;
    const result = await getWeekAnswers(week);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}

/** The browser body is parsed down to the answers and `version`; only the new one is returned. */
export const PUT = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseSaveAnswersBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { week } = await context.params;
    const result = await saveWeekAnswers(week, parsed.data);
    return result.ok ? Response.json(result.data) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
