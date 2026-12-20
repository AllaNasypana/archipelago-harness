import type { NextRequest } from 'next/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getGoalCompletionImpact } from '@/lib/api/get-goal-completion-impact';

type RouteContext = { params: Promise<{ goalId: string }> };

/**
 * The Weeks that completing a Goal leaves needing a review, and the stays flag.
 * A GET: it may renew the access token but never ends the session or touches a cookie; the
 * client leaves through `session_*`.
 */
export async function GET(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const { goalId } = await params;
    const result = await getGoalCompletionImpact(goalId);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
