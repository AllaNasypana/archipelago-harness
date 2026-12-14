import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getWorkspaceRevision } from '@/lib/api/get-workspace-revision';

/**
 * The caller's Workspace revision from the api. A GET: it may renew the access token but never
 * ends the session or touches a cookie; the client leaves through `session_*` on its own reads
 * (D-03-41). The page poll ignores a failure (D-05-28).
 */
export async function GET(): Promise<Response> {
  try {
    const result = await getWorkspaceRevision();
    return result.ok
      ? Response.json(result.data, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
