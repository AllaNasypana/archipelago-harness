import { randomUUID } from 'node:crypto';
import {
  craftJwt,
  decodeJwtPart,
} from '../../../../test/support/jwt-fixtures.js';
import { JoseAccessTokenIssuer } from './jose-access-token-issuer.js';

const SECRET = 'x'.repeat(40);
const NOW = new Date('2026-01-01T00:00:00.000Z');
const IAT = NOW.getTime() / 1000;
const claims = {
  userId: randomUUID(),
  sessionId: randomUUID(),
  generation: 3,
};
const wire = (overrides: Record<string, unknown> = {}) => ({
  sub: claims.userId,
  sid: claims.sessionId,
  gen: claims.generation,
  iat: IAT,
  exp: IAT + 900,
  ...overrides,
});
const at = (seconds: number) => new Date(NOW.getTime() + seconds * 1000);

describe('JoseAccessTokenIssuer', () => {
  const issuer = new JoseAccessTokenIssuer({ secret: SECRET, ttlSeconds: 900 });

  it('issues an HS256 JWT with sub, sid, gen, iat and exp = iat + ttl (AC-1)', async () => {
    const { token, expiresAt } = await issuer.issue(claims, NOW);

    expect(decodeJwtPart(token, 0)).toMatchObject({ alg: 'HS256', typ: 'JWT' });
    expect(decodeJwtPart(token, 1)).toEqual(wire());
    expect(expiresAt).toEqual(at(900));
  });

  it('verifies a generation-0 token, the registration session (AC-1)', async () => {
    const first = { ...claims, generation: 0 };
    const { token } = await issuer.issue(first, NOW);

    await expect(issuer.verify(token, at(10))).resolves.toEqual(first);
  });

  it('verifies what it issued (AC-1, AC-8)', async () => {
    const { token } = await issuer.issue(claims, NOW);

    await expect(issuer.verify(token, at(10))).resolves.toEqual(claims);
  });

  it('accepts the token one second before exp and refuses it at exp (AC-8)', async () => {
    const { token } = await issuer.issue(claims, NOW);

    await expect(issuer.verify(token, at(899))).resolves.toEqual(claims);
    await expect(issuer.verify(token, at(900))).resolves.toBeNull();
  });

  it('refuses a token signed with another secret (AC-8)', async () => {
    const token = craftJwt({
      alg: 'HS256',
      secret: 'y'.repeat(40),
      claims: wire(),
    });

    await expect(issuer.verify(token, at(1))).resolves.toBeNull();
  });

  it('accepts a hand-built HS256 token signed with the right secret, so the refusals below are about the defect (AC-8)', async () => {
    const token = craftJwt({ alg: 'HS256', secret: SECRET, claims: wire() });

    await expect(issuer.verify(token, at(1))).resolves.toEqual(claims);
  });

  it('refuses alg none (AC-8)', async () => {
    const token = craftJwt({ alg: 'none', secret: SECRET, claims: wire() });

    await expect(issuer.verify(token, at(1))).resolves.toBeNull();
  });

  it('refuses HS512 signed with the right secret (AC-8)', async () => {
    const token = craftJwt({ alg: 'HS512', secret: SECRET, claims: wire() });

    await expect(issuer.verify(token, at(1))).resolves.toBeNull();
  });

  it('refuses a tampered payload (AC-8)', async () => {
    const [header, , signature] = craftJwt({
      alg: 'HS256',
      secret: SECRET,
      claims: wire(),
    }).split('.');
    const forged = Buffer.from(JSON.stringify(wire({ gen: 99 }))).toString(
      'base64url',
    );

    await expect(
      issuer.verify(`${header}.${forged}.${signature}`, at(1)),
    ).resolves.toBeNull();
  });

  it.each(['', 'garbage', 'a.b', 'a.b.c', 'a.b.c.d'])(
    'refuses the malformed string %j (AC-8)',
    async (token) => {
      await expect(issuer.verify(token, at(1))).resolves.toBeNull();
    },
  );

  it.each([
    ['a non-UUID sid', { sid: 'not-a-uuid' }],
    ['a non-UUID sub', { sub: 'not-a-uuid' }],
    ['a negative gen', { gen: -1 }],
    ['a fractional gen', { gen: 1.5 }],
    ['a string gen', { gen: '3' }],
    ['a missing sid', { sid: undefined }],
  ])(
    'refuses a correctly signed token with %s (AC-8)',
    async (_name, override) => {
      const token = craftJwt({
        alg: 'HS256',
        secret: SECRET,
        claims: wire(override),
      });

      await expect(issuer.verify(token, at(1))).resolves.toBeNull();
    },
  );
});
