import 'server-only';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export type GoogleFlowSecrets = {
  state: string;
  nonce: string;
  codeVerifier: string;
  codeChallenge: string;
};

const randomToken = () => randomBytes(32).toString('base64url');

export function newGoogleFlowSecrets(): GoogleFlowSecrets {
  const codeVerifier = randomToken();
  return {
    state: randomToken(),
    nonce: randomToken(),
    codeVerifier,
    codeChallenge: createHash('sha256').update(codeVerifier).digest('base64url'),
  };
}

/** Constant-time comparison; `false` when the lengths differ. */
export function isSameState(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
