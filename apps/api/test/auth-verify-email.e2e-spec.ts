import { createHash, randomBytes } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertVerificationToken,
  sessionRows,
  userRow,
  verificationTokenRows,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';

const VERIFY = '/api/v1/auth/verify-email';
const START = new Date('2026-01-01T00:00:00.000Z');
const DAY = 86_400_000;
const sha256 = (value: string) =>
  createHash('sha256').update(value).digest('hex');
const newToken = () => randomBytes(32).toString('base64url');

describe('POST /api/v1/auth/verify-email (e2e)', () => {
  let app: INestApplication;
  let clock: FakeClock;
  let logs: LogCapture;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock });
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
    logs.clear();
  });

  const verify = (body: unknown) =>
    request(app.getHttpServer())
      .post(VERIFY)
      .send(body as object);

  async function seeded(
    options: {
      verified?: boolean;
      expiresAt?: Date;
      consumedAt?: Date | null;
      invalidatedAt?: Date | null;
    } = {},
  ) {
    const user = await createUser({ verified: options.verified ?? false });
    const token = newToken();
    await insertVerificationToken({
      userId: user.id,
      tokenHash: sha256(token),
      expiresAt: options.expiresAt ?? new Date(START.getTime() + DAY),
      consumedAt: options.consumedAt,
      invalidatedAt: options.invalidatedAt,
    });
    return { user, token };
  }

  const unchanged = async (userId: string, verifiedAt: Date | null) => {
    expect((await verificationTokenRows(userId))[0]!.consumed_at).toBeNull();
    expect((await userRow(userId)).email_verified_at).toEqual(verifiedAt);
  };

  describe('a valid token (AC-4)', () => {
    it('answers 204 with an empty body, verifies the email at now and consumes the token, without any session (AC-4)', async () => {
      const { user, token } = await seeded();
      clock.advance(3_600_000);

      const response = await verify({ token });

      expect(response.status).toBe(204);
      expect(response.text).toBe('');
      expect((await userRow(user.id)).email_verified_at).toEqual(clock.now());
      expect((await verificationTokenRows(user.id))[0]!.consumed_at).toEqual(
        clock.now(),
      );
      expect(await sessionRows(user.id)).toEqual([]);
    });

    it('refuses the same token again with 422 verification_link_invalid and changes nothing (AC-4)', async () => {
      const { user, token } = await seeded();
      await verify({ token });
      const verifiedAt = (await userRow(user.id)).email_verified_at;
      clock.advance(60_000);

      const response = await verify({ token });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'verification_link_invalid' });
      expect((await userRow(user.id)).email_verified_at).toEqual(verifiedAt);
    });

    it('answers 204 for the unused token of an already Verified user and keeps email_verified_at (AC-4)', async () => {
      const { user, token } = await seeded({ verified: true });
      const original = (await userRow(user.id)).email_verified_at;

      const response = await verify({ token });

      expect(response.status).toBe(204);
      expect((await userRow(user.id)).email_verified_at).toEqual(original);
      expect((await verificationTokenRows(user.id))[0]!.consumed_at).toEqual(
        clock.now(),
      );
    });

    it('is a POST-only route: a GET with the same token is 404 route_not_found and consumes nothing (AC-4)', async () => {
      const { user, token } = await seeded();

      const get = await request(app.getHttpServer()).get(
        `${VERIFY}?token=${token}`,
      );

      expect(get.status).toBe(404);
      expect(get.body).toEqual({ code: 'route_not_found' });
      await unchanged(user.id, null);
      expect((await verify({ token })).status).toBe(204);
    });

    it('accepts a token without a bearer credential and ignores one that is invalid (AC-4)', async () => {
      const { token } = await seeded();

      const response = await request(app.getHttpServer())
        .post(VERIFY)
        .set('Authorization', 'Bearer not-a-valid-token')
        .send({ token });

      expect(response.status).toBe(204);
    });
  });

  describe('refused tokens (AC-5)', () => {
    it('answers 422 verification_link_expired at exactly the expiry instant and changes nothing (AC-5)', async () => {
      const { user, token } = await seeded({ expiresAt: START });

      const response = await verify({ token });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'verification_link_expired' });
      await unchanged(user.id, null);
    });

    it('still accepts the token 1 ms before its expiry (AC-4, AC-5)', async () => {
      const { token } = await seeded({
        expiresAt: new Date(START.getTime() + 1),
      });

      expect((await verify({ token })).status).toBe(204);
    });

    it.each([
      ['an unknown token', () => ({})],
      [
        'a consumed token past its expiry',
        () => ({ consumedAt: START, expiresAt: new Date(START.getTime() - 1) }),
      ],
      [
        'an invalidated token before its expiry',
        () => ({ invalidatedAt: START }),
      ],
    ])(
      'answers 422 verification_link_invalid for %s and changes nothing (AC-5)',
      async (name, options) => {
        const { user, token } = await seeded(options());
        const sent = name === 'an unknown token' ? newToken() : token;
        const before = await verificationTokenRows(user.id);

        const response = await verify({ token: sent });

        expect(response.status).toBe(422);
        expect(response.body).toEqual({ code: 'verification_link_invalid' });
        expect(await verificationTokenRows(user.id)).toEqual(before);
        expect((await userRow(user.id)).email_verified_at).toBeNull();
      },
    );

    it('answers 422 verification_link_invalid, not 400, for a 1024-character unknown token (AC-5)', async () => {
      const response = await verify({ token: 'a'.repeat(1024) });

      expect(response.status).toBe(422);
      expect(response.body).toEqual({ code: 'verification_link_invalid' });
    });

    it('gives byte-identical bodies for an unknown token and for consumed tokens of Verified and Unverified users, with no fieldErrors (AC-5)', async () => {
      const consumedVerified = await seeded({
        verified: true,
        consumedAt: START,
      });
      const consumedUnverified = await seeded({ consumedAt: START });

      const responses = [
        await verify({ token: newToken() }),
        await verify({ token: consumedVerified.token }),
        await verify({ token: consumedUnverified.token }),
      ];

      for (const response of responses) {
        expect(response.status).toBe(422);
        expect(Object.keys(response.body)).toEqual(['code']);
      }
      expect(new Set(responses.map((response) => response.text)).size).toBe(1);
    });
  });

  describe('request validation (AC-5)', () => {
    it.each([
      ['an empty object', {}],
      ['an empty token', { token: '' }],
      ['a numeric token', { token: 123 }],
      ['a 1025-unit token', { token: 'a'.repeat(1025) }],
    ])(
      'answers 400 validation_failed on token for %s (AC-5)',
      async (_name, body) => {
        const response = await verify(body);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(Object.keys(response.body.fieldErrors)).toEqual(['token']);
      },
    );

    it('rejects an extra property with 400 and leaves a valid token unconsumed (AC-5)', async () => {
      const { user, token } = await seeded();

      const response = await verify({ token, extra: 1 });

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(Object.keys(response.body.fieldErrors)).toEqual(['extra']);
      await unchanged(user.id, null);
    });

    it('answers 400 validation_failed for a JSON array body (AC-5)', async () => {
      const response = await request(app.getHttpServer())
        .post(VERIFY)
        .set('content-type', 'application/json')
        .send('[]');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
    });

    it('answers 400 validation_failed when there is no body (AC-5)', async () => {
      const response = await request(app.getHttpServer()).post(VERIFY);

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
    });
  });

  describe('concurrency (AC-6)', () => {
    it('lets exactly one of 5 simultaneous requests answer 204 and the rest 422 verification_link_invalid (AC-6)', async () => {
      const { user, token } = await seeded();

      const responses = await Promise.all(
        Array.from({ length: 5 }, () => verify({ token })),
      );

      const statuses = responses
        .map((response) => response.status)
        .sort((a, b) => a - b);
      expect(statuses).toEqual([204, 422, 422, 422, 422]);
      for (const response of responses.filter((r) => r.status === 422)) {
        expect(response.body).toEqual({ code: 'verification_link_invalid' });
      }
      expect((await userRow(user.id)).email_verified_at).toEqual(clock.now());
      const consumed = (await verificationTokenRows(user.id)).filter(
        (row) => row.consumed_at !== null,
      );
      expect(consumed).toHaveLength(1);
    });
  });

  describe('logging (AC-3)', () => {
    it('writes one line with exactly { userId } on success and never the token or its hash (AC-3, AC-4)', async () => {
      const { user, token } = await seeded();
      logs.clear();

      const response = await verify({ token });

      expect(response.status).toBe(204);
      const lines = logs
        .entries()
        .filter((entry) => entry.message === 'email verified');
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({ level: 'log', userId: user.id });
      expect(
        Object.keys(lines[0]!).filter(
          (key) => !['level', 'message', 'context', 'timestamp'].includes(key),
        ),
      ).toEqual(['userId']);
      expect(logs.raw()).not.toContain(token);
      expect(logs.raw()).not.toContain(sha256(token));
    });

    it('writes no line for an expired, invalid or malformed request (AC-3, AC-5)', async () => {
      const expired = await seeded({ expiresAt: START });
      const consumed = await seeded({ consumedAt: START });
      logs.clear();

      const responses = [
        await verify({ token: expired.token }),
        await verify({ token: consumed.token }),
        await verify({ token: newToken() }),
        await verify({}),
      ];

      expect(responses.map((response) => response.status)).toEqual([
        422, 422, 422, 400,
      ]);
      expect(logs.entries()).toEqual([]);
      for (const token of [expired.token, consumed.token]) {
        expect(logs.raw()).not.toContain(token);
        expect(logs.raw()).not.toContain(sha256(token));
      }
    });
  });
});
