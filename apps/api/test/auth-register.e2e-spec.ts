import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  sessionRows,
  uniqueTestEmail,
} from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import {
  membershipsOf,
  REGISTRATION_PASSWORD,
  REGISTRATION_POLICY,
  registeredEventsOf,
  rowCounts,
  userByEmailNormalized,
  validRegistration,
  workspacesOf,
} from './support/registration-fixtures.js';
import { counterRow, uniqueClientIp } from './support/throttle-fixtures.js';

const REGISTER = '/api/v1/auth/register';
const ACCOUNT = '/api/v1/account';
const REFRESH = '/api/v1/auth/refresh';
const START = new Date('2026-01-01T00:00:00.000Z');

describe('POST /api/v1/auth/register (e2e, US-01-03-api)', () => {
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
    logs.clear();
  });

  afterEach(cleanIdentity);

  const register = (body: unknown, ip = uniqueClientIp()) =>
    request(app.getHttpServer())
      .post(REGISTER)
      .set('X-Client-Ip', ip)
      .send(body as object);

  const registrationLines = () =>
    logs
      .entries()
      .filter(
        (entry) =>
          entry.message === 'user registered' ||
          entry.message === 'registration throttled',
      );

  describe('AC-1 a valid body', () => {
    it('answers 201 with exactly the four credential fields as ISO instants', async () => {
      const email = uniqueTestEmail();

      const response = await register(validRegistration({ email }));

      expect(response.status).toBe(201);
      await userByEmailNormalized(email);
      expect(Object.keys(response.body).sort()).toEqual([
        'accessToken',
        'accessTokenExpiresAt',
        'refreshToken',
        'sessionExpiresAt',
      ]);
      expect(response.body.accessTokenExpiresAt).toBe(
        new Date(START.getTime() + 900_000).toISOString(),
      );
      expect(response.body.sessionExpiresAt).toBe(
        new Date(START.getTime() + 30 * 86_400_000).toISOString(),
      );
      expect(response.body.accessToken).toEqual(expect.any(String));
      expect(response.body.refreshToken).toEqual(expect.any(String));
    });

    it('signs the user in: the token reaches GET /account with the trimmed name and email, unverified, and the refresh token renews the session', async () => {
      const email = uniqueTestEmail();

      const response = await register(
        validRegistration({
          fullName: '  Ada Lovelace  ',
          email: `  ${email}  `,
        }),
      );
      expect(response.status).toBe(201);
      await userByEmailNormalized(email);

      const account = await request(app.getHttpServer())
        .get(ACCOUNT)
        .set('Authorization', `Bearer ${response.body.accessToken}`);
      expect(account.status).toBe(200);
      expect(account.body).toMatchObject({
        fullName: 'Ada Lovelace',
        email,
        emailVerified: false,
      });

      const refreshed = await request(app.getHttpServer())
        .post(REFRESH)
        .send({ refreshToken: response.body.refreshToken });
      expect(refreshed.status).toBe(200);
    });

    it('commits the rows the spec lists, once each', async () => {
      const email = uniqueTestEmail();

      const response = await register(validRegistration({ email }));

      expect(response.status).toBe(201);
      const user = (await userByEmailNormalized(email))!;
      expect(user).toMatchObject({
        email_verified_at: null,
        session_generation: 0,
      });
      expect(await workspacesOf(user.id)).toHaveLength(1);
      expect(await membershipsOf(user.id)).toHaveLength(1);
      expect(await registeredEventsOf(user.id)).toHaveLength(1);
      expect(await sessionRows(user.id)).toHaveLength(1);
    });

    it('logs exactly one info line with { userId } and never the email, name, password or tokens', async () => {
      const email = uniqueTestEmail();

      const response = await register(
        validRegistration({ email, fullName: 'Grace Hopper' }),
      );

      expect(response.status).toBe(201);
      const user = (await userByEmailNormalized(email))!;
      const lines = registrationLines();
      expect(lines).toHaveLength(1);
      expect(lines[0]).toMatchObject({
        level: 'log',
        message: 'user registered',
        userId: user.id,
      });
      const standard = new Set(['level', 'message', 'context', 'timestamp']);
      expect(
        Object.keys(lines[0]!).filter((key) => !standard.has(key)),
      ).toEqual(['userId']);
      const raw = logs.raw();
      for (const secret of [
        email,
        'Grace Hopper',
        REGISTRATION_PASSWORD,
        response.body.accessToken as string,
        response.body.refreshToken as string,
      ]) {
        expect(raw).not.toContain(secret);
      }
    });
  });

  describe('AC-3 a duplicate email', () => {
    it('answers 409 email_already_registered without fieldErrors, adds no row and counts one failure, whatever the letter case and spaces', async () => {
      const existing = await createUser({ passwordHash: 'fake$pw' });
      const ip = uniqueClientIp();
      const before = await rowCounts();

      const response = await register(
        validRegistration({ email: `  ${existing.email.toUpperCase()}  ` }),
        ip,
      );

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'email_already_registered' });
      const after = await rowCounts();
      expect({ ...after, throttle_counters: 0 }).toEqual({
        ...before,
        throttle_counters: 0,
      });
      expect(
        (await counterRow('client', ip, REGISTRATION_POLICY))?.failure_count,
      ).toBe(1);
      expect(registrationLines()).toEqual([]);
    });

    it('creates no second account when the same valid body is sent twice: 201, then 409', async () => {
      const body = validRegistration();
      const ip = uniqueClientIp();

      const first = await register(body, ip);
      const second = await register(body, ip);

      expect(first.status).toBe(201);
      expect(second.status).toBe(409);
      expect(second.body).toEqual({ code: 'email_already_registered' });
      const user = (await userByEmailNormalized(body.email as string))!;
      expect(await workspacesOf(user.id)).toHaveLength(1);
      expect(await membershipsOf(user.id)).toHaveLength(1);
      expect(await registeredEventsOf(user.id)).toHaveLength(1);
      expect(await sessionRows(user.id)).toHaveLength(1);
    });
  });

  describe('AC-6 the stored time zone', () => {
    it.each([
      ['Europe/Kyiv', 'Europe/Kyiv'],
      ['europe/kyiv', 'europe/kyiv'],
      ['UTC', 'UTC'],
      ['Etc/GMT+3', 'Etc/GMT+3'],
      ['+02:00', 'UTC'],
      ['', 'UTC'],
      [' Europe/Kyiv', 'UTC'],
      ['Foo/Bar', 'UTC'],
      [42, 'UTC'],
      [null, 'UTC'],
      [undefined, 'UTC'],
    ])('stores %j as %j and never answers 400', async (timeZone, stored) => {
      const email = uniqueTestEmail();

      const response = await register(validRegistration({ email, timeZone }));

      expect(response.status).toBe(201);
      expect((await userByEmailNormalized(email))!.time_zone).toBe(stored);
    });
  });
});
