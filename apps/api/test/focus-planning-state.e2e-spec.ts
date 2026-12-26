import type { INestApplication } from '@nestjs/common';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';

const PATH = '/api/v1/focus/planning-state';
const START = new Date('2026-03-18T12:00:00.000Z');
const C = '2026-03-16';
const KEYS = [
  'currentWeekStart',
  'finalized',
  'kind',
  'lastPlannableWeekEnd',
  'lastPlannableWeekStart',
  'nextWeekStart',
  'plannable',
  'previousWeekStart',
  'reviewable',
  'timeZone',
  'weekEnd',
  'weekStart',
];

describe('GET /api/v1/focus/planning-state (e2e, US-06-01-api)', () => {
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

  const read = (token: string | undefined, query: string) =>
    getWith(app, `${PATH}${query}`, token);

  describe('the answer (AC-1, AC-3)', () => {
    it('answers 200 with exactly the twelve fields for the current week (AC-1, AC-3, AC-4; US-08-12-api AC-2, AC-3)', async () => {
      const user = await weekCaller(app);

      const response = await read(user.token, `?week=${C}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        weekStart: C,
        weekEnd: '2026-03-22',
        timeZone: 'UTC',
        kind: 'current',
        finalized: false,
        plannable: true,
        currentWeekStart: C,
        lastPlannableWeekStart: '2026-04-13',
        previousWeekStart: '2026-03-09',
        nextWeekStart: '2026-03-23',
        lastPlannableWeekEnd: '2026-04-19',
        reviewable: false,
      });
      expect(Object.keys(response.body).sort()).toEqual(KEYS);
    });

    it.each([
      ['the first week of use, past', '2026-03-09', true],
      ['the week before the first week of use', '2026-03-02', false],
      ['the current week', C, false],
    ])(
      'says whether Reflection reviews %s (%s): %s (US-08-12-api AC-1, AC-2, AC-3)',
      async (_name, week, reviewable) => {
        const user = await weekCaller(app, [
          { timeZone: 'UTC', effectiveFromWeek: '2026-03-09' },
        ]);

        const response = await read(user.token, `?week=${week}`);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({ reviewable });
        expect(Object.keys(response.body).sort()).toEqual(KEYS);
      },
    );

    it.each([
      ['the first Monday', '0001-01-01', null, '0001-01-08'],
      ['the Monday after the first', '0001-01-08', '0001-01-01', '0001-01-15'],
      ['the Monday before the last', '9999-12-13', '9999-12-06', '9999-12-20'],
      ['the last Monday', '9999-12-20', '9999-12-13', null],
    ])(
      'names the neighbours of %s (%s) as %s and %s (AC-2)',
      async (_name, week, previousWeekStart, nextWeekStart) => {
        const user = await weekCaller(app);

        const response = await read(user.token, `?week=${week}`);

        expect(response.status).toBe(200);
        expect(response.body.previousWeekStart).toBe(previousWeekStart);
        expect(response.body.nextWeekStart).toBe(nextWeekStart);
        expect(response.body.lastPlannableWeekEnd).toBe('2026-04-19');
        expect(Object.keys(response.body).sort()).toEqual(KEYS);
      },
    );

    it.each([
      ['C-1w', '2026-03-09', 'past', false],
      ['C', '2026-03-16', 'current', true],
      ['C+1w', '2026-03-23', 'future', true],
      ['C+4w', '2026-04-13', 'future', true],
      ['C+5w', '2026-04-20', 'future', false],
      ['a far future Monday', '9999-12-20', 'future', false],
    ])(
      'answers 200 for %s (%s) as %s, plannable %s (AC-1, AC-3)',
      async (_name, week, kind, plannable) => {
        const user = await weekCaller(app);

        const response = await read(user.token, `?week=${week}`);

        expect(response.status).toBe(200);
        expect(response.body).toMatchObject({
          weekStart: week,
          kind,
          plannable,
          currentWeekStart: C,
          lastPlannableWeekStart: '2026-04-13',
        });
      },
    );

    it('moves currentWeekStart and lastPlannableWeekStart by a week when the clock does (AC-3)', async () => {
      clock.set(new Date('2026-03-23T00:00:00Z'));
      const user = await weekCaller(app);

      const response = await read(user.token, `?week=${C}`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        kind: 'past',
        plannable: false,
        currentWeekStart: '2026-03-23',
        lastPlannableWeekStart: '2026-04-20',
        lastPlannableWeekEnd: '2026-04-26',
      });
    });

    it('writes no week row on a 200 for a past, the current and a future week (AC-1)', async () => {
      const user = await weekCaller(app);

      for (const week of [
        '2026-03-09',
        C,
        '2026-04-13',
        '0001-01-01',
        '9999-12-20',
      ]) {
        expect((await read(user.token, `?week=${week}`)).status).toBe(200);
      }

      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('keeps the earlier zone for a week before a later timezone entry (AC-5)', async () => {
      const user = await weekCaller(app, [
        { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' },
        { timeZone: 'Asia/Tokyo', effectiveFromWeek: '2026-06-01' },
      ]);

      const earlier = await read(user.token, `?week=${C}`);
      const later = await read(user.token, '?week=2026-06-01');

      expect(earlier.body).toMatchObject({ timeZone: 'UTC' });
      expect(later.body).toMatchObject({
        timeZone: 'Asia/Tokyo',
        weekEnd: '2026-06-07',
      });
    });
  });

  describe('validation (AC-2)', () => {
    it.each([
      ['missing', ''],
      ['empty', '?week='],
      ['malformed', '?week=2026-3-16'],
      ['text', '?week=tomorrow'],
      ['full-width digits', '?week=２０２６-03-16'],
      ['above the bound, a Monday', '?week=9999-12-27'],
      ['above the bound, not a Monday', '?week=9999-12-21'],
      ['repeated', `?week=${C}&week=2026-03-23`],
    ])(
      'answers 400 with exactly week: calendar_date when week is %s (AC-2)',
      async (_name, query) => {
        const user = await weekCaller(app);

        const response = await read(user.token, query);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors).toEqual({ week: ['calendar_date'] });
        expect(await weekRowsOf(user.workspaceId)).toEqual([]);
      },
    );

    it('answers 400 with exactly week: monday for a date that is not a Monday (AC-2)', async () => {
      const user = await weekCaller(app);

      const response = await read(user.token, '?week=2026-03-17');

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors).toEqual({ week: ['monday'] });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });

    it('answers 400 naming an unknown parameter whitelist_validation (AC-2, ADR-011)', async () => {
      const user = await weekCaller(app);

      const response = await read(
        user.token,
        `?week=${C}&workspaceId=${user.workspaceId}`,
      );

      expect(response.status).toBe(400);
      expect(response.body.code).toBe('validation_failed');
      expect(response.body.fieldErrors).toEqual({
        workspaceId: ['whitelist_validation'],
      });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });

  describe('session, cache and Workspace (AC-6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-6)', async (_name, token) => {
      const response = await read(token, `?week=${C}`);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('sets Cache-Control: no-store on the 200 (AC-6)', async () => {
      const user = await weekCaller(app);

      const response = await read(user.token, `?week=${C}`);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
    });

    it('answers 500 internal_error, creating no week row, without a timezone entry (AC-6)', async () => {
      const user = await weekCaller(app, []);

      const response = await read(user.token, `?week=${C}`);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error' });
      expect(await weekRowsOf(user.workspaceId)).toEqual([]);
    });
  });
});
