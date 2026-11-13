import { createHmac } from 'node:crypto';

const encode = (value: object): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

/** Builds a JWT without any JWT library, so a test can forge what the adapter must refuse. */
export function craftJwt(options: {
  alg: 'HS256' | 'HS512' | 'none';
  secret: string;
  claims: Record<string, unknown>;
}): string {
  const signingInput = `${encode({ alg: options.alg, typ: 'JWT' })}.${encode(options.claims)}`;
  if (options.alg === 'none') return `${signingInput}.`;
  const hmac = options.alg === 'HS256' ? 'sha256' : 'sha512';
  const signature = createHmac(hmac, options.secret)
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${signature}`;
}

export function decodeJwtPart(
  token: string,
  index: 0 | 1,
): Record<string, unknown> {
  return JSON.parse(
    Buffer.from(token.split('.')[index] ?? '', 'base64url').toString('utf8'),
  ) as Record<string, unknown>;
}
