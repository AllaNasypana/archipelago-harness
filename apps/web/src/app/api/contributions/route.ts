import type { NextRequest } from 'next/server';
import {
  contributionFiltersSchema,
  isDateRangeOrdered,
  parseCreateContributionBody,
} from '@/features/contributions/server';
import { createContribution } from '@/lib/api/create-contribution';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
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
    if (!isDateRangeOrdered(filters)) {
      return Response.json(
        {
          code: 'validation_failed',
          fieldErrors: { from: ['date_range_order'], to: ['date_range_order'] },
        },
        { status: 400 },
      );
    }

    const result = await listContributionPage({ ...filters, cursor: query.cursor });
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}

/** The browser body is parsed down to the five known keys, never forwarded raw. */
export const POST = withSameOrigin(async (request) => {
  try {
    const parsed = parseCreateContributionBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    const result = await createContribution(parsed.data);
    return result.ok
      ? Response.json({ id: result.data.id }, { status: 201 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
