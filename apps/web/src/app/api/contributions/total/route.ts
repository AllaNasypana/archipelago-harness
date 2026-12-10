import type { NextRequest } from 'next/server';
import {
  contributionTotalQuerySchema,
  dateRangeOrderResponse,
  isDateRangeOrdered,
} from '@/features/contributions/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getContributionTotal } from '@/lib/api/get-contribution-total';
import { searchParamsRecord } from '@/lib/utils/search-params-record';

/**
 * The total time of the Contributions that match the filters. A GET: it never ends the session or
 * touches a cookie. Only the four filters and `excludeId` are read, a malformed one is dropped like
 * on the page, a reversed range is a `400` that never reaches NestJS; every other key is ignored.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const query = contributionTotalQuerySchema.parse(
      searchParamsRecord(request.nextUrl.searchParams),
    );
    if (!isDateRangeOrdered(query)) return dateRangeOrderResponse();

    const result = await getContributionTotal(query);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
