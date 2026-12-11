import { parseUpdateContributionBody } from '@/features/contributions/server';
import { deleteContribution } from '@/lib/api/delete-contribution';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { updateContribution } from '@/lib/api/update-contribution';
import { withSameOrigin } from '@/lib/auth/same-origin';

type RouteContext = { params: Promise<{ id: string }> };

/** The browser body is parsed down to `date`, `durationMinutes`, `note` and `version`, never forwarded raw. */
export const PATCH = withSameOrigin(async (request, context?: RouteContext) => {
  try {
    const parsed = parseUpdateContributionBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    if (!context) return bffErrorResponse(unexpectedFailure);
    const { id } = await context.params;
    const result = await updateContribution(id, parsed.data);
    return result.ok
      ? Response.json({ id: result.data.id }, { status: 200 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});

/** Deletes with no body; the id comes from the path only. */
export const DELETE = withSameOrigin(async (_request, context?: RouteContext) => {
  try {
    if (!context) return bffErrorResponse(unexpectedFailure);
    const { id } = await context.params;
    const result = await deleteContribution(id);
    return result.ok ? new Response(null, { status: 204 }) : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
