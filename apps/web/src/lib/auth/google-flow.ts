import 'server-only';
import { cookies } from 'next/headers';
import {
  deleteExpiredGoogleFlows,
  insertGoogleFlow,
  takeGoogleFlowByHash,
  type GoogleFlowRow,
  type NewGoogleFlow,
} from '@/lib/db/google-flow-repository';
import { GOOGLE_FLOW_COOKIE, GOOGLE_FLOW_SECONDS } from './constants';
import { googleAuthorizationUrl } from './google-authorization-url';
import { parseGoogleConfig } from './google-config';
import { clearGoogleFlowCookie, setGoogleFlowCookie } from './google-flow-cookie';
import { newGoogleFlowSecrets } from './google-flow-secrets';
import { hashSessionId, isWellFormedSessionId, newSessionId } from './session-id';

/** What `start` knows: the secrets, the row id and the expiry are generated inside `beginGoogleFlow`. */
export type GoogleFlowStart = Pick<NewGoogleFlow, 'origin' | 'locale'> & {
  timeZone?: string;
  reason?: string;
  returnTo?: string;
};

/**
 * Stores the flow row, sets its cookie and returns the Google URL; `null` on a storage error.
 * The request is read first, then the clock and the randomness (Cache Components, web-patterns §12).
 */
export async function beginGoogleFlow(input: GoogleFlowStart, now?: Date): Promise<string | null> {
  const store = await cookies();
  const at = now ?? new Date();
  const config = parseGoogleConfig(process.env);
  const secrets = newGoogleFlowSecrets();
  const id = newSessionId();
  try {
    await deleteExpiredGoogleFlows(at);
    await insertGoogleFlow({
      idHash: hashSessionId(id),
      state: secrets.state,
      nonce: secrets.nonce,
      codeVerifier: secrets.codeVerifier,
      origin: input.origin,
      locale: input.locale,
      reason: input.reason ?? null,
      returnTo: input.returnTo ?? null,
      timeZone: input.timeZone ?? null,
      expiresAt: new Date(at.getTime() + GOOGLE_FLOW_SECONDS * 1000),
    });
  } catch {
    return null;
  }
  setGoogleFlowCookie(store, id);
  return googleAuthorizationUrl(config, secrets);
}

/** Reads the flow cookie, always clears it and takes the row once; never throws, never logs. */
export async function takeGoogleFlow(now?: Date): Promise<GoogleFlowRow | null> {
  const store = await cookies();
  const at = now ?? new Date();
  const id = store.get(GOOGLE_FLOW_COOKIE)?.value;
  clearGoogleFlowCookie(store);
  if (!id || !isWellFormedSessionId(id)) return null;
  try {
    const row = await takeGoogleFlowByHash(hashSessionId(id));
    return row && row.expiresAt > at ? row : null;
  } catch {
    return null;
  }
}
