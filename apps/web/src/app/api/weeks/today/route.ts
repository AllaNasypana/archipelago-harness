import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getToday } from '@/lib/api/get-today';

/**
 * Today and the current week from the api. A GET: it may renew the access token but never ends
 * the session or touches a cookie; the client leaves through `session_*` (D-03-41).
 */
export async function GET(): Promise<Response> {
  try {
    const result = await getToday();
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
