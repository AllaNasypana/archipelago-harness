import { createHash, randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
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
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { reached } from './support/protected-test.module.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const SIGN_IN = '/api/v1/auth/sign-in';
const REFRESH = '/api/v1/auth/refresh';
const PROTECTED = '/api/v1/test/protected';
const START = new Date('2026-01-01T00:00:00.000Z');
const DAY = 86_400_000;
const HOUR = 3_600_000;
const IDLE = 7 * DAY;
const ISO_Z = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const at = (base: Date, offsetMs: number) =>
  new Date(base.getTime() + offsetMs);

describe('POST /api/v1/auth/refresh (e2e)', () => {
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
  });

  const refresh = (refreshToken: unknown) =>
    request(app.getHttpServer()).post(REFRESH).send({ refreshToken });
  const protectedGet = (accessToken: string) =>
    request(app.getHttpServer())
      .get(PROTECTED)
      .set('Authorization', `Bearer ${accessToken}`);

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

  /** Explicit times relative to the test clock; never the fixture defaults (plan: Rule for TEST_FIRST). */
  async function seeded(times: {
    createdAt: Date;
    absoluteExpiresAt: Date;
    lastActivityAt: Date;
    revoked?: boolean;
  }) {
    const user = await createUser({ passwordHash: 'fake$pw' });
    await setSessionGeneration(user.id, 1);
    const refreshToken = randomBytes(32).toString('base64url');
    const sessionId = await insertSession({
      userId: user.id,
      generation: 1,
      refreshTokenHash: sha256(refreshToken),
      createdAt: times.createdAt,
      absoluteExpiresAt: times.absoluteExpiresAt,
      lastActivityAt: times.lastActivityAt,
      revokedAt: times.revoked ? times.createdAt : null,
    });
    return { user, sessionId, refreshToken };
  }

  describe('rotation (AC-1)', () => {
    it('answers 200 with a fresh token pair, keeps the absolute deadline and restarts the idle clock (AC-1)', async () => {
      const { row, user, refreshToken } = await signedIn();
      clock.advance(HOUR);

      const response = await refresh(refreshToken);

      expect(response.status).toBe(200);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body.refreshToken).not.toBe(refreshToken);
      expect(response.body.accessTokenExpiresAt).toMatch(ISO_Z);
      expect(response.body.sessionExpiresAt).toBe(
        row.absolute_expires_at.toISOString(),
      );
      const [after] = await sessionRows(user.id);
      expect(after!.absolute_expires_at).toEqual(row.absolute_expires_at);
      expect(after!.last_activity_at).toEqual(clock.now());
      expect(after!.revoked_at).toBeNull();
    });

    it('issues an access token the guard accepts and a refresh token that refreshes again (AC-1)', async () => {
      const { refreshToken } = await signedIn();
      clock.advance(HOUR);
      const first = await refresh(refreshToken);

      const guarded = await protectedGet(first.body.accessToken);
      const second = await refresh(first.body.refreshToken);

      expect(guarded.status).toBe(200);
      expect(second.status).toBe(200);
      expect(second.body.refreshToken).not.toBe(first.body.refreshToken);
    });

    it('answers 401 session_invalid for the used token and leaves the session valid (AC-1, C3)', async () => {
      const { user, refreshToken } = await signedIn();
      const first = await refresh(refreshToken);

      const replay = await refresh(refreshToken);

      expect(replay.status).toBe(401);
      expect(replay.body).toEqual({ code: 'session_invalid' });
      const latest = await refresh(first.body.refreshToken);
      expect(latest.status).toBe(200);
      const [row] = await sessionRows(user.id);
      expect(row!.revoked_at).toBeNull();
    });
  });

  describe('concurrency (AC-2)', () => {
    it('lets exactly one of two simultaneous refreshes win and keeps the session (AC-2)', async () => {
      const { user, refreshToken } = await signedIn();

      const responses = await Promise.all([
        refresh(refreshToken),
        refresh(refreshToken),
      ]);

      expect(
        responses.map((response) => response.status).sort((a, b) => a - b),
      ).toEqual([200, 401]);
      const winner = responses.find((response) => response.status === 200)!;
      const loser = responses.find((response) => response.status === 401)!;
      expect(loser.body).toEqual({ code: 'session_invalid' });
      const [row] = await sessionRows(user.id);
      expect(row!.revoked_at).toBeNull();
      expect((await protectedGet(winner.body.accessToken)).status).toBe(200);
      expect((await refresh(winner.body.refreshToken)).status).toBe(200);
    });
  });

  describe('absolute limit (AC-3)', () => {
    it('refreshes 1 ms before the deadline without moving it, and answers 401 session_expired at it (AC-3, C4)', async () => {
      const T = at(START, 10 * DAY);
      const { user, refreshToken } = await seeded({
        createdAt: at(T, -29 * DAY),
        absoluteExpiresAt: T,
        lastActivityAt: at(T, -DAY),
      });

      clock.set(at(T, -1));
      const early = await refresh(refreshToken);
      expect(early.status).toBe(200);
      expect(early.body.sessionExpiresAt).toBe(T.toISOString());
      expect((await sessionRows(user.id))[0]!.absolute_expires_at).toEqual(T);

      clock.set(T);
      const late = await refresh(early.body.refreshToken);
      expect(late.status).toBe(401);
      expect(late.body).toEqual({ code: 'session_expired' });
    });
  });

  describe('idle limit (AC-4)', () => {
    it('refreshes 1 ms before 7 idle days, restarts the idle clock, and refuses exactly 7 idle days (AC-4, C4)', async () => {
      const L = at(START, 2 * DAY);
      const times = {
        createdAt: at(L, -DAY),
        absoluteExpiresAt: at(L, 29 * DAY),
        lastActivityAt: L,
      };
      const first = await seeded(times);

      clock.set(at(L, IDLE - 1));
      const early = await refresh(first.refreshToken);
      expect(early.status).toBe(200);
      expect((await sessionRows(first.user.id))[0]!.last_activity_at).toEqual(
        clock.now(),
      );

      clock.set(at(L, IDLE + HOUR));
      expect((await refresh(early.body.refreshToken)).status).toBe(200);

      const second = await seeded(times);
      clock.set(at(L, IDLE));
      const late = await refresh(second.refreshToken);
      expect(late.status).toBe(401);
      expect(late.body).toEqual({ code: 'session_expired' });
    });
  });

  describe('everything else is session_invalid (AC-5)', () => {
    const expectInvalid = (response: { status: number; body: unknown }) => {
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    };

    it('refuses an unknown token', async () => {
      expectInvalid(await refresh(randomBytes(32).toString('base64url')));
    });

    it('refuses the token of a revoked session', async () => {
      const { row, refreshToken } = await signedIn();
      await revokeSession(row.id, START);

      expectInvalid(await refresh(refreshToken));
    });

    it('refuses the token of a session replaced by a newer sign-in', async () => {
      const first = await signedIn();
      const second = await request(app.getHttpServer())
        .post(SIGN_IN)
        .set('X-Client-Ip', uniqueClientIp())
        .send({ email: first.user.email, password: 'pw' });
      expect(second.status).toBe(200);

      expectInvalid(await refresh(first.refreshToken));
      expect((await refresh(second.body.refreshToken)).status).toBe(200);
    });

    it('refuses the token of a session of an older generation', async () => {
      const { user, row, refreshToken } = await signedIn();
      await setSessionGeneration(user.id, row.generation + 1);

      expectInvalid(await refresh(refreshToken));
    });

    it('answers session_invalid, not session_expired, for a revoked session past its absolute deadline (C1, D-01-24)', async () => {
      const { refreshToken } = await seeded({
        createdAt: at(START, -30 * DAY),
        absoluteExpiresAt: at(START, -1),
        lastActivityAt: at(START, -DAY),
        revoked: true,
      });

      expectInvalid(await refresh(refreshToken));
    });

    it('answers session_invalid, not session_expired, for a replaced session past the idle limit (C1, D-01-24)', async () => {
      const { user, refreshToken } = await seeded({
        createdAt: at(START, -20 * DAY),
        absoluteExpiresAt: at(START, 10 * DAY),
        lastActivityAt: at(START, -IDLE),
      });
      await setSessionGeneration(user.id, 2);

      expectInvalid(await refresh(refreshToken));
    });
  });

  describe('request validation (AC-6)', () => {
    it.each([
      ['an empty object', {}],
      ['an empty token', { refreshToken: '' }],
      ['a numeric token', { refreshToken: 1 }],
      ['a 1025-character token', { refreshToken: 'a'.repeat(1025) }],
    ])(
      'answers 400 validation_failed on refreshToken for %s (AC-6)',
      async (_name, body) => {
        const response = await request(app.getHttpServer())
          .post(REFRESH)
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
      'answers 400 validation_failed without fieldErrors for %s (AC-6)',
      async (_name, raw) => {
        const response = await request(app.getHttpServer())
          .post(REFRESH)
          .set('content-type', 'application/json')
          .send(raw);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ code: 'validation_failed' });
      },
    );

    it('rejects an extra property, leaves the session untouched and keeps the token usable (AC-6)', async () => {
      const { user, row, refreshToken } = await signedIn();
      clock.advance(HOUR);

      const response = await request(app.getHttpServer())
        .post(REFRESH)
        .send({ refreshToken, extra: 1 });

      expect(response.status).toBe(400);
      expect(Object.keys(response.body.fieldErrors)).toEqual(['extra']);
      const [after] = await sessionRows(user.id);
      expect(after!.refresh_token_hash).toBe(row.refresh_token_hash);
      expect(after!.last_activity_at).toEqual(row.last_activity_at);
      expect((await refresh(refreshToken)).status).toBe(200);
    });

    it('lets a 1024-character token pass the DTO and answers 401 session_invalid (AC-6)', async () => {
      const response = await refresh('a'.repeat(1024));

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });
  });

  describe('logging (AC-7)', () => {
    it('writes no log line and leaks no secret across 200, 401 and 400 outcomes (AC-7)', async () => {
      const { row, accessToken, refreshToken } = await signedIn();
      const expired = await seeded({
        createdAt: at(START, -30 * DAY),
        absoluteExpiresAt: at(START, -1),
        lastActivityAt: at(START, -DAY),
      });
      clock.advance(HOUR);
      logs.clear();

      const ok = await refresh(refreshToken);
      const used = await refresh(refreshToken);
      const expiredRefresh = await refresh(expired.refreshToken);
      const unknown = await refresh(randomBytes(32).toString('base64url'));
      const bad = await request(app.getHttpServer())
        .post(REFRESH)
        .send({ refreshToken, extra: 1 });
      const limit = at(START, 2 * HOUR);
      const guardSeed = await seeded({
        createdAt: at(START, -DAY),
        absoluteExpiresAt: limit,
        lastActivityAt: at(START, HOUR),
      });
      clock.set(at(limit, -1));
      const issued = await app.get(AccessTokenIssuer, { strict: false }).issue(
        {
          userId: guardSeed.user.id,
          sessionId: guardSeed.sessionId,
          generation: 1,
        },
        clock.now(),
      );
      clock.set(limit);
      const guarded = await protectedGet(issued.token);

      expect(ok.status).toBe(200);
      expect(used.status).toBe(401);
      expect(expiredRefresh.body).toEqual({ code: 'session_expired' });
      expect(unknown.status).toBe(401);
      expect(bad.status).toBe(400);
      expect(guarded.body).toEqual({ code: 'session_expired' });
      expect(logs.entries()).toEqual([]);
      const raw = logs.raw();
      for (const secret of [
        refreshToken,
        ok.body.refreshToken,
        sha256(refreshToken),
        sha256(ok.body.refreshToken),
        expired.refreshToken,
        guardSeed.refreshToken,
        issued.token,
        accessToken,
        ok.body.accessToken,
        row.id,
        expired.sessionId,
        guardSeed.sessionId,
      ]) {
        expect(raw).not.toContain(secret);
      }
    });
  });
});
