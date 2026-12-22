import 'server-only';
import type {
  GetWorkspaceRevisionData,
  WorkspaceRevisionResponseDto,
} from '@archipelago/api-client';
import { isRevision } from '@/lib/utils/is-revision';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';
import { apiFailure, unexpectedFailure } from './errors';
import { getUnrenewedAccessToken } from './live-access-token';
import type { Result } from './types';

const REVISION_PATH = '/api/v1/workspace/revision' satisfies GetWorkspaceRevisionData['url'];

function toRevision(body: unknown): WorkspaceRevisionResponseDto | null {
  if (typeof body !== 'object' || body === null) return null;
  const { revision } = body as Record<string, unknown>;
  return isRevision(revision) ? { revision } : null;
}

/**
 * The caller's Workspace revision as the api states it (US-05-13-api), or `null` without a call
 * when the access token is due for renewal: a background poll never renews it. Never throws,
 * never retries, never logs (AGENTS.md §7).
 */
export async function getWorkspaceRevision(): Promise<Result<WorkspaceRevisionResponseDto | null>> {
  try {
    const token = await getUnrenewedAccessToken();
    if (!token.ok) return token;
    if (token.data === null) return { ok: true, data: null };

    const response = await fetch(`${parseApiBaseUrl(process.env)}${REVISION_PATH}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${token.data}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
    if (response.status !== 200) {
      return await apiFailure(response, {
        expected: [
          [401, 'session_invalid'],
          [401, 'session_expired'],
        ],
        fields: [],
      });
    }
    const revision = toRevision(await response.json());
    return revision ? { ok: true, data: revision } : unexpectedFailure;
  } catch {
    return unexpectedFailure;
  }
}
