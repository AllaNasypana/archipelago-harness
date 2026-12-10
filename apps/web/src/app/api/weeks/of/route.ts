import type { NextRequest } from 'next/server';
import { isDateShape } from '@/features/contributions/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getWeekOf } from '@/lib/api/get-week-of';

/**
 * The week of a date from the api. A GET: it may renew the access token but never ends the
 * session or touches a cookie. A missing or malformed `date` is a `400` that never reaches NestJS.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const date = request.nextUrl.searchParams.get('date');
    if (!isDateShape(date)) {
      return Response.json({ code: 'validation_failed' }, { status: 400 });
    }
    const result = await getWeekOf(date);
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
