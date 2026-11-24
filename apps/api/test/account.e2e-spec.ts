import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  revokeSession,
  sessionRows,
  setSessionGeneration,
  userRow,
} from './support/identity-fixtures.js';
import { craftJwt } from './support/jwt-fixtures.js';
import { captureLogs } from './support/log-capture.js';

const ACCOUNT = '/api/v1/account';
const START = new Date('2026-01-01T00:00:00.000Z');

describe('GET /api/v1/account (e2e)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  const secret = process.env.JWT_ACCESS_SECRET!;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({
      clock,
      hasher: new FakePasswordHasher(),
      extraImports: [],
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(START));

  const get = (authorization?: string, path = ACCOUNT) => {
    const call = request(app.getHttpServer()).get(path);
    return authorization ? call.set('Authorization', authorization) : call;
  };

  async function signedIn(options: {
    email?: string;
    fullName?: string;
    verified?: boolean;
  }) {
    const user = await createUser({ passwordHash: 'fake$pw', ...options });
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    const [row] = await sessionRows(user.id);
    const iat = START.getTime() / 1000;
    return {
      user,
      row: row!,
      token: response.body.accessToken as string,
      claims: {
        sub: user.id,
        sid: row!.id,
        gen: row!.generation,
        iat,
        exp: iat + 900,
      },
    };
  }

  it('returns the caller account with no-store, the display email and Unicode kept (AC-1)', async () => {
    const { token } = await signedIn({
      email: 'Mixed.Case@Test.Archipelago.Local',
      fullName: 'Ада Lovelace',
    });

    const response = await get(`Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      fullName: 'Ада Lovelace',
      email: 'Mixed.Case@Test.Archipelago.Local',
      emailVerified: true,
    });
    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('reports emailVerified false for an Unverified user and does not refuse the request (AC-3)', async () => {
    const { token } = await signedIn({
      verified: false,
      fullName: 'Unverified',
    });

    const response = await get(`Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ emailVerified: false });
  });

  describe('refusals (AC-2)', () => {
    async function expectRefused(authorization?: string) {
      const response = await get(authorization);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    }

    it.each([
      ['no Authorization header', undefined],
      ['a non-bearer scheme', 'Basic abc'],
      ['a bearer with garbage', 'Bearer garbage'],
    ])('refuses %s', async (_name, header) => {
      await expectRefused(header);
    });

    it('refuses a token signed with another secret, while the real secret is accepted', async () => {
      const { claims } = await signedIn({});

      await expectRefused(
        `Bearer ${craftJwt({ alg: 'HS256', secret: 'y'.repeat(40), claims })}`,
      );
      expect(
        (await get(`Bearer ${craftJwt({ alg: 'HS256', secret, claims })}`))
          .status,
      ).toBe(200);
    });

    it('refuses an expired token', async () => {
      const { token } = await signedIn({});
      clock.advance(900_000);

      await expectRefused(`Bearer ${token}`);
    });

    it('refuses the token of a revoked session, while it worked before', async () => {
      const { row, token } = await signedIn({});
      expect((await get(`Bearer ${token}`)).status).toBe(200);

      await revokeSession(row.id, START);

      await expectRefused(`Bearer ${token}`);
    });

    it('refuses the token of an older session generation', async () => {
      const { user, token } = await signedIn({});
      await setSessionGeneration(
        user.id,
        (await userRow(user.id)).session_generation + 1,
      );

      await expectRefused(`Bearer ${token}`);
    });
  });

  describe('the account comes only from the token (AC-4)', () => {
    it('ignores another user id and email in the query string', async () => {
      const a = await signedIn({ fullName: 'User A' });
      const b = await signedIn({ fullName: 'User B' });

      const response = await request(app.getHttpServer())
        .get(ACCOUNT)
        .query({ userId: a.user.id, email: a.user.email })
        .set('Authorization', `Bearer ${b.token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        fullName: 'User B',
        email: b.user.email,
        emailVerified: true,
      });
    });

    it('ignores another user id and email in a JSON body on GET, never 400', async () => {
      const a = await signedIn({ fullName: 'User A' });
      const b = await signedIn({ fullName: 'User B' });

      const response = await request(app.getHttpServer())
        .get(ACCOUNT)
        .set('Authorization', `Bearer ${b.token}`)
        .send({ userId: a.user.id, email: a.user.email });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        fullName: 'User B',
        email: b.user.email,
      });
    });

    it('answers 404 route_not_found for /account/<id>', async () => {
      const a = await signedIn({});
      const b = await signedIn({});

      const response = await get(
        `Bearer ${b.token}`,
        `${ACCOUNT}/${a.user.id}`,
      );

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ code: 'route_not_found' });
    });
  });

  describe('logging (AC-7)', () => {
    it('writes no log line on 200 and none with the email or Full Name, also on a 401', async () => {
      const { row, token, user } = await signedIn({
        email: 'Log.Check@Test.Archipelago.Local',
        fullName: 'Секретне Імя',
      });
      const logs = captureLogs();
      try {
        logs.clear();
        const ok = await get(`Bearer ${token}`);
        expect(ok.status).toBe(200);
        expect(logs.entries()).toEqual([]);
        expect(logs.raw()).not.toContain(user.email);
        expect(logs.raw()).not.toContain('Секретне Імя');

        await revokeSession(row.id, START);
        const refused = await get(`Bearer ${token}`);
        expect(refused.status).toBe(401);
        expect(logs.raw()).not.toContain(user.email);
        expect(logs.raw()).not.toContain('Секретне Імя');
      } finally {
        logs.restore();
      }
    });
  });
});
