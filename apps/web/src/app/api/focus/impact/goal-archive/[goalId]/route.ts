import type { NextRequest } from 'next/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getGoalArchiveImpact } from '@/lib/api/get-goal-archive-impact';

type RouteContext = { params: Promise<{ goalId: string }> };

/**
 * The Weeks that archiving a Goal leaves needing a review.
 * A GET: it may renew the access token but never ends the session or touches a cookie; the
 * client leaves through `session_*`.
 */
export async function GET(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const { goalId } = await params;
    const result = await getGoalArchiveImpact(goalId);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
