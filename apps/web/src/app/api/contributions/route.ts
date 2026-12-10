import type { NextRequest } from 'next/server';
import {
  contributionFiltersSchema,
  dateRangeOrderResponse,
  isDateRangeOrdered,
  parseCreateContributionBody,
} from '@/features/contributions/server';
import { createContribution } from '@/lib/api/create-contribution';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getWeekOf } from '@/lib/api/get-week-of';
import { listContributionPage } from '@/lib/api/list-contributions';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';
import { parseListCursor } from '@/lib/utils/parse-list-cursor';
import { searchParamsRecord } from '@/lib/utils/search-params-record';

/**
 * One page of the Contributions List (25 rows, `limit` is fixed server-side). A GET: it may renew
 * the access token but never ends the session or touches a cookie; the client leaves through
 * `session_*`. Only `cursor` and the four filters are read, a malformed filter is dropped like on
 * the page, a reversed range is a `400` and never reaches NestJS; every other key is ignored.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const record = searchParamsRecord(request.nextUrl.searchParams);
    const query = parseListCursor(record);
    if (!query.ok) return Response.json(query.error, { status: 400 });
    const filters = contributionFiltersSchema.parse(record);
    if (!isDateRangeOrdered(filters)) return dateRangeOrderResponse();

    const result = await listContributionPage({ ...filters, cursor: query.cursor });
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}

/**
 * The browser body is parsed down to the five known keys, never forwarded raw. The answer is the
 * saved entry and its week from the api; a failed week read leaves the week out and never ends
 * the session (the save stands).
 */
export const POST = withSameOrigin(async (request) => {
  try {
    const parsed = parseCreateContributionBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    const result = await createContribution(parsed.data);
    if (!result.ok) return await sessionFailureResponse(result);
    const week = await getWeekOf(result.data.date);
    return Response.json({ ...result.data, ...(week.ok ? week.data : {}) }, { status: 201 });
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
