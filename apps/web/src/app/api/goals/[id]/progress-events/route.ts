import type { NextRequest } from 'next/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { listGoalProgressEvents } from '@/lib/api/list-goal-progress-events';
import { parseListCursor } from '@/lib/utils/parse-list-cursor';
import { searchParamsRecord } from '@/lib/utils/search-params-record';

type RouteContext = { params: Promise<{ id: string }> };

/**
 * One page (10) of a Goal's Progress History, newest first. A GET: it may renew the access token
 * but never ends the session or touches a cookie; the client leaves through `session_*`. Only
 * `cursor` is read (an empty or repeated one is a `400` that never reaches NestJS); `limit` and
 * every other key are ignored.
 */
export async function GET(request: NextRequest, { params }: RouteContext): Promise<Response> {
  try {
    const query = parseListCursor(searchParamsRecord(request.nextUrl.searchParams));
    if (!query.ok) return Response.json(query.error, { status: 400 });

    const { id } = await params;
    const result = await listGoalProgressEvents(id, query.cursor);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
