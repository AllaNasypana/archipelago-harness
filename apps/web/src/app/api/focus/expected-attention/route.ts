import type { NextRequest } from 'next/server';
import { parseExpectedAttentionQuery } from '@/features/focus/server';
import { bffErrorResponse, unexpectedFailure } from '@/lib/api/errors';
import { getExpectedAttention } from '@/lib/api/get-expected-attention';

/**
 * The Expected Attention of 1 to 100 Goals in order. A GET: it never ends the session or touches a
 * cookie. Only `goalId` is read; other keys are ignored.
 */
export async function GET(request: NextRequest): Promise<Response> {
  try {
    const query = parseExpectedAttentionQuery(request.nextUrl.searchParams);
    if (!query.ok) return bffErrorResponse({ ok: false, status: 400, error: query.error });

    const result = await getExpectedAttention(query.goalIds);
    return result.ok
      ? Response.json({ items: result.data }, { headers: { 'Cache-Control': 'no-store' } })
      : bffErrorResponse(result);
  } catch {
    return bffErrorResponse(unexpectedFailure);
  }
}
