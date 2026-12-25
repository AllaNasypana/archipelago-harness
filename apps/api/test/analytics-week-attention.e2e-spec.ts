import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';

const ATTENTION = (week: string) => `/api/v1/analytics/weeks/${week}/attention`;
const PLANS = '/api/v1/focus/plans';
const CONTRIBUTIONS = '/api/v1/contributions';
const START = new Date('2026-03-18T12:00:00.123Z');
const W = '2026-03-16';

type Entry = { goalId: string; plannedAttention: number };

describe('GET /api/v1/analytics/weeks/{week}/attention (e2e, US-06-11-api)', () => {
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

  const read = (token: string | undefined, week: string = W) =>
    getWith(app, ATTENTION(week), token);
  const bearer = (call: request.Test, token: string) =>
    call.set('Authorization', `Bearer ${token}`);
  const confirm = (token: string, goals: Entry[], week: string = W) =>
    bearer(request(app.getHttpServer()).post(`${PLANS}/${week}`), token).send({
      version: 0,
      goals,
    });
  const track = (
    token: string,
    goalId: string,
    durationMinutes: number,
    date = '2026-03-17',
  ) =>
    bearer(request(app.getHttpServer()).post(CONTRIBUTIONS), token).send({
      goalId,
      date,
      durationMinutes,
      requestId: randomUUID(),
    });
  const entry = (goalId: string, plannedAttention: number): Entry => ({
    goalId,
    plannedAttention,
  });

  async function seeded(
    count = 3,
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  /** Plan [a 40, b 30]; minutes a 1, b 1, c 2 (unplanned): tracked 4. */
  async function planAndTrack() {
    const user = await seeded();
    const [a, b, c] = user.goalIds as [string, string, string];
    expect(
      (await confirm(user.token, [entry(a, 40), entry(b, 30)])).status,
    ).toBe(201);
    for (const [goalId, minutes] of [
      [a, 1],
      [b, 1],
      [c, 2],
    ] as const) {
      expect((await track(user.token, goalId, minutes)).status).toBe(201);
    }
    return { user, a, b, c };
  }

  it('answers 200 no-store with the minutes and the Focus, Unplanned and actual shares of the Original and the Current version, unrounded (AC-2, AC-7)', async () => {
    const { user, a, b, c } = await planAndTrack();

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(Object.keys(response.body).sort()).toEqual([
      'current',
      'goals',
      'original',
      'timeZone',
      'trackedMinutes',
      'weekStart',
    ]);
    expect(response.body).toMatchObject({
      weekStart: W,
      timeZone: 'UTC',
      trackedMinutes: 4,
    });
    expect(
      response.body.goals.map((g: { goalId: string; minutes: number }) => [
        g.goalId,
        g.minutes,
      ]),
    ).toEqual([
      [c, 2],
      [a, 1],
      [b, 1],
    ]);
    expect(response.body.original).toEqual(response.body.current);
    expect(response.body.current).toMatchObject({
      version: 1,
      focusMinutes: 2,
      unplannedMinutes: 2,
      focus: 50,
      unplanned: 50,
    });
    expect(
      response.body.current.goals.map(
        (g: { goalId: string; plannedAttention: number; actual: number }) => [
          g.goalId,
          g.plannedAttention,
          g.actual,
        ],
      ),
    ).toEqual([
      [a, 40, 25],
      [b, 30, 25],
    ]);
    expect(
      response.body.current.unplannedGoals.map(
        (g: { goalId: string; minutes: number; actual: number }) => [
          g.goalId,
          g.minutes,
          g.actual,
        ],
      ),
    ).toEqual([[c, 2, 50]]);
    expect(Object.keys(response.body.current.goals[0]).sort()).toEqual([
      'actual',
      'archived',
      'completed',
      'goalId',
      'minutes',
      'name',
      'plannedAttention',
      'project',
    ]);
    expect(JSON.stringify(response.body)).not.toMatch(/workspace|priority/i);
  });

  it('keeps an unrounded third as the plain number 100 * minutes / tracked (AC-2, BR-026)', async () => {
    const user = await seeded(2);
    const [a, b] = user.goalIds as [string, string];
    await confirm(user.token, [entry(a, 40)]);
    await track(user.token, a, 1);
    await track(user.token, b, 2);

    const response = await read(user.token);

    expect(response.body.current.focus).toBe((100 * 1) / 3);
    expect(response.body.current.unplanned).toBe((100 * 2) / 3);
  });

  it('answers 0 minutes and null shares, never 0, for a confirmed plan without Contributions (AC-4)', async () => {
    const user = await seeded(2);
    const [a] = user.goalIds as [string];
    await confirm(user.token, [entry(a, 40)]);

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body.trackedMinutes).toBe(0);
    expect(response.body.current).toMatchObject({
      focusMinutes: 0,
      unplannedMinutes: 0,
      focus: null,
      unplanned: null,
      unplannedGoals: [],
    });
    expect(response.body.current.goals[0]).toMatchObject({
      goalId: a,
      minutes: 0,
      actual: null,
    });
  });

  it('answers null original and current with the minutes for a week without a plan, and writes no plan row (AC-5, AC-6)', async () => {
    const user = await seeded(2);
    const [a] = user.goalIds as [string];
    await track(user.token, a, 25);
    const plans = await planRowsOf(user.workspaceId);

    const response = await read(user.token);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      trackedMinutes: 25,
      original: null,
      current: null,
    });
    expect(response.body.goals).toHaveLength(1);
    expect(await planRowsOf(user.workspaceId)).toEqual(plans);
  });

  it('answers trackedMinutes 0, no goals and null versions to a second user for the same Monday, never 403 or 404 (AC-5, NFR-002)', async () => {
    const { user: owner } = await planAndTrack();
    expect(owner.token).toBeTruthy();
    const other = await seeded(1);

    const response = await read(other.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      weekStart: W,
      timeZone: 'UTC',
      trackedMinutes: 0,
      goals: [],
      original: null,
      current: null,
    });
  });

  it.each([
    ['a past Monday', '2026-03-02'],
    ['a future Monday', '2026-03-30'],
    ['a far-future Monday', '2099-01-05'],
  ])('answers 200 for %s (AC-7)', async (_name, week) => {
    const user = await seeded(1);

    const response = await read(user.token, week);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({ weekStart: week, trackedMinutes: 0 });
  });

  it.each([
    ['no token', undefined],
    ['a garbage token', 'garbage'],
  ])('answers 401 session_invalid with %s (AC-7)', async (_name, token) => {
    const response = await read(token);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'session_invalid' });
  });

  it.each([
    ['a date that is not a Monday', '2026-03-17'],
    ['a malformed date', '2026-3-16'],
    ['text', 'tomorrow'],
    ['an impossible date', '2026-02-30'],
  ])('answers 400 validation_failed for %s (AC-7)', async (_name, week) => {
    const user = await seeded(1);

    const response = await read(user.token, week);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('validation_failed');
    expect(Object.keys(response.body.fieldErrors)).toEqual(['week']);
  });
});
