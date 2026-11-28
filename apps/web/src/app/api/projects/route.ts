import { parseCreateProjectBody } from '@/features/projects/server';
import { createProject } from '@/lib/api/create-project';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { sessionFailureResponse } from '@/lib/api/session-failure-response';
import { withSameOrigin } from '@/lib/auth/same-origin';

/** The browser body is parsed down to `name`, `description` and `priority`, never forwarded raw. */
export const POST = withSameOrigin(async (request) => {
  try {
    const parsed = parseCreateProjectBody(await request.json().catch(() => undefined));
    if (!parsed.ok) return Response.json(parsed.error, { status: 400 });

    const result = await createProject(parsed.data);
    return result.ok
      ? Response.json({ id: result.data.id, name: result.data.name }, { status: 201 })
      : await sessionFailureResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
});
