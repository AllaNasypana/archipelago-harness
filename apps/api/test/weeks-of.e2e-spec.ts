import type { INestApplication } from '@nestjs/common';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

const OF = '/api/v1/weeks/of';
const START = new Date('2026-03-18T12:00:00.000Z');

describe('GET /api/v1/weeks/of (e2e, US-04-02-api)', () => {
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

  const of = (token: string | undefined, query: string) =>
    getWith(app, `${OF}${query}`, token);

  describe('the answer (AC-2)', () => {
    it.each([
      ['a Monday', '2026-03-16', '2026-03-16', '2026-03-22'],
      ['a Sunday', '2026-03-22', '2026-03-16', '2026-03-22'],
      ['midweek', '2026-03-18', '2026-03-16', '2026-03-22'],
      ['a future date', '2031-07-09', '2031-07-07', '2031-07-13'],
      [
        'a date before the first entry',
        '2000-01-01',
        '1999-12-27',
        '2000-01-02',
      ],
      ['the lowest date', '0001-01-01', '0001-01-01', '0001-01-07'],
      ['the highest accepted date', '9999-12-26', '9999-12-20', '9999-12-26'],
    ])(
      'answers 200 with exactly weekStart and weekEnd for %s (AC-2)',
      async (_name, date, weekStart, weekEnd) => {
        const user = await weekCaller(app);

        const response = await of(user.token, `?date=${date}`);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ weekStart, weekEnd });
        expect(Object.keys(response.body).sort()).toEqual([
          'weekEnd',
          'weekStart',
        ]);
      },
    );
  });

  describe('validation (AC-3)', () => {
    it.each([
      ['missing', ''],
      ['empty', '?date='],
      ['malformed', '?date=2026-3-16'],
      ['text', '?date=tomorrow'],
      ['impossible', '?date=2026-02-30'],
      ['below year 0001', '?date=0000-01-01'],
      ['above the last week that fits', '?date=9999-12-27'],
      ['the last day of 9999', '?date=9999-12-31'],
      ['a date-time', '?date=2026-03-16T00:00:00Z'],
      ['repeated', '?date=2026-03-16&date=2026-03-17'],
    ])(
      'answers 400 validation_failed with fieldErrors.date calendar_date when date is %s (AC-3)',
      async (_name, query) => {
        const user = await weekCaller(app);

        const response = await of(user.token, query);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors.date).toEqual(['calendar_date']);
      },
    );

    it('answers 400 validation_failed for an unknown timeZone parameter, naming it whitelist_validation (AC-3, F2)', async () => {
      const user = await weekCaller(app);

      const response = await of(
        user.token,
        '?date=2026-03-16&timeZone=Asia/Tokyo',
      );

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors.timeZone).toEqual([
        'whitelist_validation',
      ]);
    });
  });

  describe('session and Workspace (AC-5)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-5)', async (_n, token) => {
      const response = await of(token, '?date=2026-03-16');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 before validating the query (AC-5)', async () => {
      const response = await of(undefined, '');

      expect(response.status).toBe(401);
    });

    it('sets Cache-Control: no-store on the 200 (AC-5)', async () => {
      const user = await weekCaller(app);

      const response = await of(user.token, '?date=2026-03-16');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    });
  });

  describe('no timezone entry (AC-6, D-04-17)', () => {
    it('answers 500 internal_error, creating no week row (AC-6)', async () => {
      const user = await weekCaller(app, []);

      const response = await of(user.token, '?date=2026-03-16');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error' });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('writes no week row on a successful read either (AC-6)', async () => {
      const user = await weekCaller(app);

      const response = await of(user.token, '?date=2026-03-16');

      expect(response.status).toBe(200);
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });
});
