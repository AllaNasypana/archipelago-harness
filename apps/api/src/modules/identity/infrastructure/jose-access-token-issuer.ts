import { jwtVerify, SignJWT } from 'jose';
import {
  AccessTokenIssuer,
  type AccessTokenClaims,
  type IssuedAccessToken,
} from '../application/access-token-issuer.js';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** HS256 access JWT `{ sub, sid, gen, iat, exp }` (ADR-010); the clock is passed in, never read. */
export class JoseAccessTokenIssuer extends AccessTokenIssuer {
  private readonly key: Uint8Array;
  private readonly ttlSeconds: number;

  constructor(config: { secret: string; ttlSeconds: number }) {
    super();
    this.key = new TextEncoder().encode(config.secret);
    this.ttlSeconds = config.ttlSeconds;
  }

  async issue(
    { userId, sessionId, generation }: AccessTokenClaims,
    now: Date,
  ): Promise<IssuedAccessToken> {
    const issuedAt = Math.floor(now.getTime() / 1000);
    const expiresAt = issuedAt + this.ttlSeconds;
    const token = await new SignJWT({ sid: sessionId, gen: generation })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(userId)
      .setIssuedAt(issuedAt)
      .setExpirationTime(expiresAt)
      .sign(this.key);
    return { token, expiresAt: new Date(expiresAt * 1000) };
  }

  async verify(token: string, now: Date): Promise<AccessTokenClaims | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: ['HS256'],
        currentDate: now,
      });
      const { sub, sid, gen } = payload;
      if (
        typeof sub !== 'string' ||
        !UUID.test(sub) ||
        typeof sid !== 'string' ||
        !UUID.test(sid) ||
        typeof gen !== 'number' ||
        !Number.isInteger(gen) ||
        gen < 0
      ) {
        return null;
      }
      return { userId: sub, sessionId: sid, generation: gen };
    } catch {
      return null;
    }
  }
}
