import { createHash, randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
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
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { reached } from './support/protected-test.module.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const SIGN_IN = '/api/v1/auth/sign-in';
const SIGN_OUT = '/api/v1/auth/sign-out';
const REFRESH = '/api/v1/auth/refresh';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const DAY = 86_400_000;
const HOUR = 3_600_000;
const IDLE = 7 * DAY;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const at = (base: Date, offsetMs: number) =>
  new Date(base.getTime() + offsetMs);

describe('POST /api/v1/auth/sign-out (e2e)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
    logs = captureLogs();
  });

  afterAll(async () => {
    logs?.restore();
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => {
    clock.set(START);
    reached.count = 0;
    logs.clear();
  });

  const signOut = (refreshToken: unknown) =>
    request(app.getHttpServer()).post(SIGN_OUT).send({ refreshToken });
  const refresh = (refreshToken: string) =>
    request(app.getHttpServer()).post(REFRESH).send({ refreshToken });
  const protectedGet = (accessToken: string) =>
    request(app.getHttpServer())
      .get(PROTECTED)
      .set('Authorization', `Bearer ${accessToken}`);
  const signOutLines = () =>
    logs.entries().filter((entry) => entry.message === 'session signed out');

  async function signedIn() {
    const user = await createUser({ passwordHash: 'fake$pw' });
    const response = await request(app.getHttpServer())
      .post(SIGN_IN)
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    const [row] = await sessionRows(user.id);
    return {
      user,
      row: row!,
      accessToken: response.body.accessToken as string,
      refreshToken: response.body.refreshToken as string,
    };
  }

  /** Explicit times relative to the test clock; never the fixture defaults. */
  async function seeded(times: {
    createdAt: Date;
    absoluteExpiresAt: Date;
    lastActivityAt: Date;
  }) {
    const user = await createUser({ passwordHash: 'fake$pw' });
    await setSessionGeneration(user.id, 1);
    const refreshToken = randomBytes(32).toString('base64url');
    const sessionId = await insertSession({
      userId: user.id,
      generation: 1,
      refreshTokenHash: sha256(refreshToken),
      ...times,
    });
    return { user, sessionId, refreshToken };
  }

  describe('a live session (AC-1)', () => {
    it('answers 204 with an empty body and stamps revokedAt with now, changing nothing else (AC-1)', async () => {
      const { user, row, refreshToken } = await signedIn();
      clock.advance(HOUR);

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      const [after] = await sessionRows(user.id);
      expect(after!.revoked_at).toEqual(clock.now());
      expect(after!.refresh_token_hash).toBe(row.refresh_token_hash);
      expect(after!.last_activity_at).toEqual(row.last_activity_at);
    });

    it('refuses the access token with 401 session_invalid afterwards (AC-1)', async () => {
      const { accessToken, refreshToken } = await signedIn();
      expect((await protectedGet(accessToken)).status).toBe(200);

      await signOut(refreshToken);

      const guarded = await protectedGet(accessToken);
      expect(guarded.status).toBe(401);
      expect(guarded.body).toEqual({ code: 'session_invalid' });
    });

    it('refuses the refresh token with 401 session_invalid afterwards (AC-1)', async () => {
      const { refreshToken } = await signedIn();

      await signOut(refreshToken);

      const response = await refresh(refreshToken);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('leaves the sessionGeneration of the user unchanged (AC-1)', async () => {
      const { user, refreshToken } = await signedIn();
      const before = (await userRow(user.id)).session_generation;

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await userRow(user.id)).session_generation).toBe(before);
    });
  });

  describe('nothing to revoke (AC-2)', () => {
    it('answers 204 for an unknown token and leaves other sessions alone (AC-2)', async () => {
      const { user, row } = await signedIn();

      const response = await signOut(randomBytes(32).toString('base64url'));

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect((await sessionRows(user.id))[0]).toEqual(row);
    });

    it('answers 204 for an already revoked session and keeps its original revokedAt (AC-2)', async () => {
      const { user, row, refreshToken } = await signedIn();
      const T0 = at(START, -HOUR);
      await revokeSession(row.id, T0);

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await sessionRows(user.id))[0]!.revoked_at).toEqual(T0);
    });

    it('answers 204 for a superseded session and leaves it unrevoked (AC-2)', async () => {
      const { user, row, refreshToken } = await signedIn();
      await setSessionGeneration(user.id, row.generation + 1);

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await sessionRows(user.id))[0]!.revoked_at).toBeNull();
    });

    it('answers 204 twice in sequence and keeps the first revokedAt (AC-2)', async () => {
      const { user, refreshToken } = await signedIn();
      const first = await signOut(refreshToken);
      const stamped = (await sessionRows(user.id))[0]!.revoked_at;
      clock.advance(HOUR);

      const second = await signOut(refreshToken);

      expect([first.status, second.status]).toEqual([204, 204]);
      expect(stamped).toEqual(START);
      expect((await sessionRows(user.id))[0]!.revoked_at).toEqual(stamped);
    });
  });

  describe('an expired session (AC-3)', () => {
    it('answers 204 and leaves revokedAt null past the absolute limit (AC-3)', async () => {
      const T = at(START, 10 * DAY);
      const { user, refreshToken } = await seeded({
        createdAt: at(T, -30 * DAY),
        absoluteExpiresAt: T,
        lastActivityAt: at(T, -DAY),
      });
      clock.set(T);

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await sessionRows(user.id))[0]!.revoked_at).toBeNull();
    });

    it('answers 204 and leaves revokedAt null at exactly 7 idle days (AC-3)', async () => {
      const L = at(START, 2 * DAY);
      const { user, refreshToken } = await seeded({
        createdAt: at(L, -DAY),
        absoluteExpiresAt: at(L, 29 * DAY),
        lastActivityAt: L,
      });
      clock.set(at(L, IDLE));

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await sessionRows(user.id))[0]!.revoked_at).toBeNull();
    });

    it('still revokes 1 ms before the idle limit (AC-3)', async () => {
      const L = at(START, 2 * DAY);
      const { user, refreshToken } = await seeded({
        createdAt: at(L, -DAY),
        absoluteExpiresAt: at(L, 29 * DAY),
        lastActivityAt: L,
      });
      clock.set(at(L, IDLE - 1));

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      expect((await sessionRows(user.id))[0]!.revoked_at).toEqual(clock.now());
    });
  });

  describe('request validation (AC-4)', () => {
    it.each([
      ['an empty object', {}],
      ['an empty token', { refreshToken: '' }],
      ['a numeric token', { refreshToken: 1 }],
      ['a 1025-unit token', { refreshToken: 'a'.repeat(1025) }],
      [
        'a 1026-UTF-16-unit emoji token',
        { refreshToken: '\u{1F600}'.repeat(513) },
      ],
    ])(
      'answers 400 validation_failed on refreshToken for %s (AC-4)',
      async (_name, body) => {
        const response = await request(app.getHttpServer())
          .post(SIGN_OUT)
          .send(body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual([
          'refreshToken',
        ]);
        expect(Object.keys(response.body).sort()).toEqual([
          'code',
          'fieldErrors',
        ]);
      },
    );

    it.each([
      ['invalid JSON', '{'],
      ['a JSON array', '[]'],
      ['JSON null', 'null'],
      ['a JSON string', '"x"'],
      ['a JSON number', '1'],
    ])(
      'answers 400 validation_failed without fieldErrors for %s (AC-4)',
      async (_name, raw) => {
        const response = await request(app.getHttpServer())
          .post(SIGN_OUT)
          .set('content-type', 'application/json')
          .send(raw);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ code: 'validation_failed' });
      },
    );

    it('answers 400 validation_failed when there is no body at all (AC-4)', async () => {
      const response = await request(app.getHttpServer()).post(SIGN_OUT);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
    });

    it('rejects an extra property and leaves the live session unrevoked (AC-4)', async () => {
      const { user, refreshToken } = await signedIn();

      const response = await request(app.getHttpServer())
        .post(SIGN_OUT)
        .send({ refreshToken, extra: 1 });

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual(['extra']);
      expect((await sessionRows(user.id))[0]!.revoked_at).toBeNull();
      expect((await refresh(refreshToken)).status).toBe(200);
    });

    it.each([
      ['1024 ASCII units', 'a'.repeat(1024)],
      ['1024 UTF-16 units of emoji', '\u{1F600}'.repeat(512)],
    ])('accepts %s and answers 204 (AC-4)', async (_name, token) => {
      const response = await signOut(token);

      expect(response.status).toBe(204);
    });
  });

  describe('concurrency (AC-5)', () => {
    it('ends a sign-out racing a refresh of the same token without a 500 and never both rotated and revoked (AC-5)', async () => {
      const { user, refreshToken } = await signedIn();

      const [out, refreshed] = await Promise.all([
        signOut(refreshToken),
        refresh(refreshToken),
      ]);

      expect(out.status).toBe(204);
      const [row] = await sessionRows(user.id);
      if (refreshed.status === 200) {
        expect(row!.revoked_at).toBeNull();
      } else {
        expect(refreshed.status).toBe(401);
        expect(refreshed.body).toEqual({ code: 'session_invalid' });
        expect(row!.revoked_at).not.toBeNull();
      }
    });

    it('answers 204 to two simultaneous sign-outs, stamps revokedAt once and logs once (AC-5, AC-6)', async () => {
      const { user, refreshToken } = await signedIn();
      logs.clear();

      const responses = await Promise.all([
        signOut(refreshToken),
        signOut(refreshToken),
      ]);

      expect(responses.map((response) => response.status)).toEqual([204, 204]);
      expect((await sessionRows(user.id))[0]!.revoked_at).toEqual(clock.now());
      expect(signOutLines()).toHaveLength(1);
    });
  });

  describe('logging (AC-6)', () => {
    it('writes one info line with exactly { userId } when a session is revoked, and no secret anywhere (AC-6)', async () => {
      const { user, row, accessToken, refreshToken } = await signedIn();
      logs.clear();

      const response = await signOut(refreshToken);

      expect(response.status).toBe(204);
      const lines = signOutLines();
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        level: 'log',
        message: 'session signed out',
        userId: user.id,
      });
      const standard = new Set(['level', 'message', 'context', 'timestamp']);
      expect(
        Object.keys(lines[0]!).filter((key) => !standard.has(key)),
      ).toEqual(['userId']);
      const raw = logs.raw();
      for (const secret of [
        refreshToken,
        sha256(refreshToken),
        accessToken,
        row.id,
      ]) {
        expect(raw).not.toContain(secret);
      }
    });

    it('writes no line for an unknown, revoked, expired or invalid request (AC-6)', async () => {
      const revoked = await signedIn();
      await revokeSession(revoked.row.id, START);
      const expired = await seeded({
        createdAt: at(START, -30 * DAY),
        absoluteExpiresAt: at(START, -1),
        lastActivityAt: at(START, -DAY),
      });
      logs.clear();

      const responses = [
        await signOut(randomBytes(32).toString('base64url')),
        await signOut(revoked.refreshToken),
        await signOut(expired.refreshToken),
        await request(app.getHttpServer()).post(SIGN_OUT).send({}),
      ];

      expect(responses.map((response) => response.status)).toEqual([
        204, 204, 204, 400,
      ]);
      expect(signOutLines()).toEqual([]);
      expect(logs.entries()).toEqual([]);
    });
  });
});
