import type { INestApplication } from '@nestjs/common';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

const TODAY = '/api/v1/weeks/today';
const START = new Date('2026-03-18T12:00:00.000Z');

describe('GET /api/v1/weeks/today (e2e, US-04-02-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;

  beforeAll(async () => {
    clock = new FakeClock(START);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(START));
  afterEach(cleanIdentity);

  describe('the answer (AC-1)', () => {
    it.each([
      [
        'midweek',
        '2026-03-18T12:00:00Z',
        '2026-03-18',
        '2026-03-16',
        '2026-03-22',
      ],
      [
        'a Monday',
        '2026-03-16T00:00:00Z',
        '2026-03-16',
        '2026-03-16',
        '2026-03-22',
      ],
      [
        'a Sunday',
        '2026-03-22T23:59:59.999Z',
        '2026-03-22',
        '2026-03-16',
        '2026-03-22',
      ],
    ])(
      'answers 200 with exactly today, weekStart and weekEnd on %s (AC-1)',
      async (_name, now, today, weekStart, weekEnd) => {
        clock.set(new Date(now));
        const user = await weekCaller(app);

        const response = await getWith(app, TODAY, user.token);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ today, weekStart, weekEnd });
        expect(Object.keys(response.body).sort()).toEqual([
          'today',
          'weekEnd',
          'weekStart',
        ]);
      },
    );
  });

  describe('the zone of the week, not UTC (AC-4)', () => {
    it.each([
      [
        'New York',
        'America/New_York',
        '2026-03-16T03:59:59.999Z',
        '2026-03-15',
        '2026-03-09',
        '2026-03-15',
      ],
      [
        'New York',
        'America/New_York',
        '2026-03-16T04:00:00.000Z',
        '2026-03-16',
        '2026-03-16',
        '2026-03-22',
      ],
      [
        'Tokyo',
        'Asia/Tokyo',
        '2026-03-15T14:59:59.999Z',
        '2026-03-15',
        '2026-03-09',
        '2026-03-15',
      ],
      [
        'Tokyo',
        'Asia/Tokyo',
        '2026-03-15T15:00:00.000Z',
        '2026-03-16',
        '2026-03-16',
        '2026-03-22',
      ],
      [
        'Kyiv, DST week',
        'Europe/Kyiv',
        '2026-03-29T20:59:59.999Z',
        '2026-03-29',
        '2026-03-23',
        '2026-03-29',
      ],
      [
        'Kyiv, DST week',
        'Europe/Kyiv',
        '2026-03-29T21:00:00.000Z',
        '2026-03-30',
        '2026-03-30',
        '2026-04-05',
      ],
    ])(
      '%s at %s answers today %s, week %s to %s (AC-4)',
      async (_name, timeZone, now, today, weekStart, weekEnd) => {
        clock.set(new Date(now));
        const user = await weekCaller(app, [
          { timeZone, effectiveFromWeek: '2026-03-02' },
        ]);

        const response = await getWith(app, TODAY, user.token);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ today, weekStart, weekEnd });
      },
    );
  });

  describe('session and Workspace (AC-5)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-5)', async (_n, token) => {
      const response = await getWith(app, TODAY, token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers each caller from its own Workspace history, taking no Workspace in the request (AC-5, ADR-011)', async () => {
      clock.set(new Date('2026-03-15T20:00:00.000Z'));
      const tokyo = await weekCaller(app, [
        { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-03-02' },
      ]);
      const newYork = await weekCaller(app, [
        { timeZone: 'America/New_York', effectiveFromWeek: '2026-03-02' },
      ]);

      const [a, b] = await Promise.all([
        getWith(app, TODAY, tokyo.token),
        getWith(app, TODAY, newYork.token),
      ]);
      const withWorkspace = await getWith(
        app,
        `${TODAY}?workspaceId=${newYork.workspaceId}`,
        tokyo.token,
      );

      expect(a.body).toEqual({
        today: '2026-03-16',
        weekStart: '2026-03-16',
        weekEnd: '2026-03-22',
      });
      expect(b.body).toEqual({
        today: '2026-03-15',
        weekStart: '2026-03-09',
        weekEnd: '2026-03-15',
      });
      expect(withWorkspace.body).not.toEqual(b.body);
    });

    it('sets Cache-Control: no-store on the 200 (AC-5)', async () => {
      const user = await weekCaller(app);

      const response = await getWith(app, TODAY, user.token);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    });
  });

  describe('no timezone entry (AC-6)', () => {
    it('answers 500 internal_error, creating no week row (AC-6)', async () => {
      const user = await weekCaller(app, []);

      const response = await getWith(app, TODAY, user.token);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error' });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('writes no week row on a successful read either (AC-6)', async () => {
      const user = await weekCaller(app);

      const response = await getWith(app, TODAY, user.token);

      expect(response.status).toBe(200);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });
});
