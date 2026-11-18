import 'server-only';
import type { SignOutData } from '@archipelago/api-client';
import { API_TIMEOUT_MS, parseApiBaseUrl } from './config';

const SIGN_OUT_PATH = '/api/v1/auth/sign-out' satisfies SignOutData['url'];

/**
 * Best-effort revoke of the refresh token. Deliberately returns `void` (not a `Result`): the BFF
 * session is already gone, so every outcome is the same to the caller (fail closed). Never throws,
 * retries or logs (AGENTS.md §7).
 */
export async function signOut(refreshToken: string): Promise<void> {
  try {
    await fetch(`${parseApiBaseUrl(process.env)}${SIGN_OUT_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
      signal: AbortSignal.timeout(API_TIMEOUT_MS),
    });
  } catch {
    // The session is already deleted here; nothing to recover.
  }
}
