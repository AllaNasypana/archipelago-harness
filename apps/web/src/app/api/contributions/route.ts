import type { NextRequest } from 'next/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { listContributionPage } from '@/lib/api/list-contributions';
import { parseListCursor } from '@/lib/utils/parse-list-cursor';
import { searchParamsRecord } from '@/lib/utils/search-params-record';

/**
 * One page of the Contributions List (25 rows, `limit` is fixed server-side). A GET: it may renew
 * the access token but never ends the session or touches a cookie; the client leaves through
 * `session_*`. Only `cursor` is read: every other key is ignored.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const query = parseListCursor(searchParamsRecord(request.nextUrl.searchParams));
    if (!query.ok) return Response.json(query.error, { status: 400 });

    const result = await listContributionPage(query.cursor);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
