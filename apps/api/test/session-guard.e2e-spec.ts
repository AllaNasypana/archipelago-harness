import type { INestApplication } from '@nestjs/common';
import { randomBytes, createHash } from 'node:crypto';
import request from 'supertest';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertSession,
  revokeSession,
  sessionRows,
  setSessionGeneration,
  userRow,
} from './support/identity-fixtures.js';
import { craftJwt } from './support/jwt-fixtures.js';
import { reached } from './support/protected-test.module.js';

const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');

describe('SessionGuard on a protected route (e2e)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  const secret = process.env.JWT_ACCESS_SECRET!;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    clock.set(START);
    reached.count = 0;
  });

  const get = (authorization?: string) => {
    const call = request(app.getHttpServer()).get(PROTECTED);
    return authorization ? call.set('Authorization', authorization) : call;
  };

  async function session() {
    const user = await createUser({ passwordHash: 'fake$pw' });
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    const [row] = await sessionRows(user.id);
    const iat = START.getTime() / 1000;
    const claims = {
      sub: user.id,
      sid: row!.id,
      gen: row!.generation,
      iat,
      exp: iat + 900,
    };
    return {
      user,
      row: row!,
      claims,
      token: response.body.accessToken as string,
    };
  }

  async function expectRefused(authorization?: string) {
    const response = await get(authorization);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'session_invalid' });
    expect(reached.count).toBe(0);
  }

  it('lets a valid token through and reaches the handler (AC-1, AC-8)', async () => {
    const { user, token } = await session();

    const response = await get(`Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ userId: user.id });
    expect(reached.count).toBe(1);
  });

  it.each([
    ['no Authorization header', undefined],
    ['a non-bearer scheme', 'Basic abc'],
    ['a bearer with garbage', 'Bearer garbage'],
  ])('refuses %s (AC-8)', async (_name, header) => {
    await expectRefused(header);
  });

  it('refuses a token signed with another secret (AC-8)', async () => {
    const { claims } = await session();

    await expectRefused(
      `Bearer ${craftJwt({ alg: 'HS256', secret: 'y'.repeat(40), claims })}`,
    );
  });

  it('accepts the same claims signed with the real secret, so the refusals are about the defect (AC-8)', async () => {
    const { claims } = await session();

    const response = await get(
      `Bearer ${craftJwt({ alg: 'HS256', secret, claims })}`,
    );

    expect(response.status).toBe(200);
  });

  it('refuses a token with alg none (AC-8)', async () => {
    const { claims } = await session();

    await expectRefused(`Bearer ${craftJwt({ alg: 'none', secret, claims })}`);
  });

  it('refuses an HS512 token signed with the real secret (AC-8)', async () => {
    const { claims } = await session();

    await expectRefused(`Bearer ${craftJwt({ alg: 'HS512', secret, claims })}`);
  });

  it('accepts a token at +899 s and refuses it at +900 s by the Clock (AC-8)', async () => {
    const { token } = await session();

    clock.advance(899_000);
    expect((await get(`Bearer ${token}`)).status).toBe(200);
    reached.count = 0;

    clock.advance(1_000);
    await expectRefused(`Bearer ${token}`);
  });

  it('refuses a token whose session was revoked (AC-3, AC-8)', async () => {
    const { row, token } = await session();
    await revokeSession(row.id, START);

    await expectRefused(`Bearer ${token}`);
  });

  it('refuses a token once the user generation was bumped (AC-3, AC-8)', async () => {
    const { user, token } = await session();
    await setSessionGeneration(
      user.id,
      (await userRow(user.id)).session_generation + 1,
    );

    await expectRefused(`Bearer ${token}`);
  });

  describe('session lifetime (AC-3, AC-4, AC-5)', () => {
    const DAY = 86_400_000;
    const IDLE = 7 * DAY;
    const at = (base: Date, offsetMs: number) =>
      new Date(base.getTime() + offsetMs);

    /** Seeds a row with explicit times and issues a live JWT for it at the clock's current instant. */
    async function seededSession(times: {
      createdAt: Date;
      absoluteExpiresAt: Date;
      lastActivityAt: Date;
    }) {
      const user = await createUser({ passwordHash: 'fake$pw' });
      await setSessionGeneration(user.id, 1);
      const sessionId = await insertSession({
        userId: user.id,
        generation: 1,
        refreshTokenHash: createHash('sha256')
          .update(randomBytes(32))
          .digest('hex'),
        ...times,
      });
      const issue = async () =>
        (
          await app
            .get(AccessTokenIssuer, { strict: false })
            .issue({ userId: user.id, sessionId, generation: 1 }, clock.now())
        ).token;
      return { user, sessionId, issue };
    }

    async function expectExpired(token: string) {
      const response = await get(`Bearer ${token}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
      expect(reached.count).toBe(0);
    }

    it('lets a JWT through 1 ms before the absolute deadline and answers 401 session_expired at it (AC-3, C4)', async () => {
      const T = at(START, 10 * DAY);
      const { issue } = await seededSession({
        createdAt: at(T, -29 * DAY),
        absoluteExpiresAt: T,
        lastActivityAt: at(T, -DAY),
      });
      clock.set(at(T, -1));
      const token = await issue();

      expect((await get(`Bearer ${token}`)).status).toBe(200);
      reached.count = 0;

      clock.set(T);
      await expectExpired(token);
    });

    it('lets a JWT through 1 ms before 7 idle days, writes nothing, and answers 401 session_expired at 7 days (AC-4, C2, C4)', async () => {
      const L = at(START, 2 * DAY);
      const { sessionId, user, issue } = await seededSession({
        createdAt: at(L, -DAY),
        absoluteExpiresAt: at(L, 29 * DAY),
        lastActivityAt: L,
      });
      clock.set(at(L, IDLE - 1));
      const token = await issue();

      expect((await get(`Bearer ${token}`)).status).toBe(200);
      const [row] = await sessionRows(user.id);
      expect(row!.id).toBe(sessionId);
      expect(row!.last_activity_at).toEqual(L);
      reached.count = 0;

      clock.set(at(L, IDLE));
      await expectExpired(token);
    });

    it('answers session_invalid, not session_expired, for a revoked session at the limit (AC-5, C1, D-01-24)', async () => {
      const T = at(START, 10 * DAY);
      const { sessionId, issue } = await seededSession({
        createdAt: at(T, -29 * DAY),
        absoluteExpiresAt: T,
        lastActivityAt: at(T, -DAY),
      });
      clock.set(at(T, -1));
      const token = await issue();
      await revokeSession(sessionId, at(T, -1));
      clock.set(T);

      await expectRefused(`Bearer ${token}`);
    });

    it('answers session_invalid, not session_expired, once the generation was bumped at the limit (AC-5, C1, D-01-24)', async () => {
      const T = at(START, 10 * DAY);
      const { user, issue } = await seededSession({
        createdAt: at(T, -29 * DAY),
        absoluteExpiresAt: T,
        lastActivityAt: at(T, -DAY),
      });
      clock.set(at(T, -1));
      const token = await issue();
      await setSessionGeneration(user.id, 2);
      clock.set(T);

      await expectRefused(`Bearer ${token}`);
    });
  });
});
