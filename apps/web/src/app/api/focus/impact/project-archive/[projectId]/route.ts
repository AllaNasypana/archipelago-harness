import type { NextRequest } from 'next/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getProjectArchiveImpact } from '@/lib/api/get-project-archive-impact';

type RouteContext = { params: Promise<{ projectId: string }> };

/**
 * The Goals an Archive takes along and the Weeks it leaves needing a review.
 * A GET: it may renew the access token but never ends the session or touches a cookie; the
 * client leaves through `session_*`.
 */
export async function GET(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const { projectId } = await params;
    const result = await getProjectArchiveImpact(projectId);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
