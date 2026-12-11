import type { NextRequest } from 'next/server';
import { contributionFiltersSchema, toLatestContributions } from '@/features/contributions/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { listContributionPage } from '@/lib/api/list-contributions';
import { searchParamsRecord } from '@/lib/utils/search-params-record';

const LATEST_LIMIT = 5;

/**
 * The newest Contributions of one Goal up to a Date, for Goal Details. A GET: it never ends the
 * session or touches a cookie. Only `goalId` and `to` are read, a malformed one is dropped; every
 * other key is ignored and the size is fixed here (ADR-013).
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const { goalId, to } = contributionFiltersSchema.parse(
      searchParamsRecord(request.nextUrl.searchParams),
    );
    const result = await listContributionPage({ goalId, to }, LATEST_LIMIT);
    return result.ok
      ? Response.json(
          { items: toLatestContributions(result.data) },
          { headers: { 'Cache-Control': 'no-store' } },
        )
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
