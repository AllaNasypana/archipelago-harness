import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getWorkspaceRevision } from '@/lib/api/get-workspace-revision';

/**
 * The caller's Workspace revision from the api, or `204` when the access token is due for renewal:
 * the poll never renews it, so an idle tab reaches the idle timeout (SES-02). It never ends the
 * session or touches a cookie; the client leaves through `session_*` on its own reads (D-03-41).
 * The page poll ignores any answer but `200` (D-05-28).
 */
export async function GET(): Promise<Response> {
  try {
    const result = await getWorkspaceRevision();
    if (!result.ok) return bffErrorResponse(result);
    const headers = { 'Cache-Control': 'no-store' };
    return result.data === null
      ? new Response(null, { status: 204, headers })
      : Response.json(result.data, { headers });
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
