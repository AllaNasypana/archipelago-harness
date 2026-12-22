import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { postGoalAction } from './support/goal-transition-e2e.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';

const PLANS = '/api/v1/focus/plans';
const START = new Date('2026-03-18T12:00:00.123Z');
const LATER = new Date('2026-03-18T12:05:00.500Z');
const W = '2026-03-16';

type Entry = { goalId: string; plannedAttention: number };
type GoalRow = Entry & { causesNeedsReview: boolean };
type Item = {
  number: number;
  confirmedAt: string;
  original: boolean;
  current: boolean;
  goals: { goalId: string; plannedAttention: number }[];
  totalPlannedAttention: number;
  unallocated: number;
  needsReview: boolean;
  needsReviewReasons: string[];
};

describe('GET /api/v1/focus/plans/{week}/versions (e2e, US-06-10-api)', () => {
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

  const list = (token: string | undefined, week: string = W) =>
    getWith(app, `${PLANS}/${week}/versions`, token);
  const bearer = (call: request.Test, token: string) =>
    call.set('Authorization', `Bearer ${token}`);
  const confirm = (token: string, goals: Entry[]) =>
    bearer(request(app.getHttpServer()).post(`${PLANS}/${W}`), token).send({
      version: 0,
      goals,
    });
  const put = (token: string, version: number, goals: Entry[]) =>
    bearer(request(app.getHttpServer()).put(`${PLANS}/${W}`), token).send({
      version,
      goals,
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

  /** v1 [c 40, a 30, b 20], then v2 [a 35, c 40] (b dropped) at LATER. */
  async function twoVersions() {
    const user = await seeded();
    const [a, b, c] = user.goalIds as [string, string, string];
    expect(
      (await confirm(user.token, [entry(c, 40), entry(a, 30), entry(b, 20)]))
        .status,
    ).toBe(201);
    clock.set(LATER);
    expect(
      (await put(user.token, 1, [entry(a, 35), entry(c, 40)])).status,
    ).toBe(200);
    return { user, a, b, c };
  }
  const idsOf = (item: Item) => item.goals.map((g) => g.goalId);

  it('answers 200 no-store with version 2 and two items newest first, with flags, ISO confirmedAt and the stored allocations (AC-1, AC-2)', async () => {
    const { user, a, b, c } = await twoVersions();

    const response = await list(user.token);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(Object.keys(response.body).sort()).toEqual([
      'items',
      'timeZone',
      'version',
      'weekStart',
    ]);
    expect(response.body).toMatchObject({
      weekStart: W,
      timeZone: 'UTC',
      version: 2,
    });
    const items = response.body.items as Item[];
    expect(
      items.map((i) => [i.number, i.original, i.current, i.confirmedAt]),
    ).toEqual([
      [2, false, true, '2026-03-18T12:05:00.500Z'],
      [1, true, false, '2026-03-18T12:00:00.123Z'],
    ]);
    expect(
      items.map((i) => i.goals.map((g) => [g.goalId, g.plannedAttention])),
    ).toEqual([
      [
        [a, 35],
        [c, 40],
      ],
      [
        [a, 30],
        [c, 40],
        [b, 20],
      ],
    ]);
    expect(
      items.map((i) => [i.totalPlannedAttention, i.unallocated, i.needsReview]),
    ).toEqual([
      [75, 25, true],
      [90, 10, true],
    ]);
  });

  it('marks only the current item for a Goal archived through the API; the earlier item follows its total (AC-1, AC-3, AC-5)', async () => {
    const { user, a, c } = await twoVersions();
    expect((await postGoalAction(app, user.token, a, 'archive')).status).toBe(
      200,
    );

    const response = await list(user.token);

    const [current, earlier] = response.body.items as Item[];
    expect(current).toMatchObject({
      number: 2,
      current: true,
      needsReview: true,
      needsReviewReasons: ['unallocated', 'inactive_goals'],
    });
    expect(
      current!.goals.map((g) => [g.goalId, (g as GoalRow).causesNeedsReview]),
    ).toEqual([
      [a, true],
      [c, false],
    ]);
    expect(earlier).toMatchObject({
      number: 1,
      current: false,
      needsReview: true,
      needsReviewReasons: ['unallocated'],
    });
    expect(earlier!.goals.map((g) => (g as GoalRow).causesNeedsReview)).toEqual(
      [false, false, false],
    );
  });

  it('answers the total only for every item of a past week (AC-3)', async () => {
    const user = await seeded(2);
    const [a, b] = user.goalIds as [string, string];
    clock.set(new Date('2026-03-10T12:00:00.000Z'));
    const created = await request(app.getHttpServer())
      .post(`${PLANS}/2026-03-09`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ version: 0, goals: [entry(a, 60), entry(b, 40)] });
    clock.set(START);
    expect(created.status).toBe(201);
    await postGoalAction(app, user.token, a, 'archive');

    const response = await list(user.token, '2026-03-09');

    const [item] = response.body.items as Item[];
    expect(item).toMatchObject({ needsReview: false, needsReviewReasons: [] });
    expect(item!.goals.map((g) => (g as GoalRow).causesNeedsReview)).toEqual([
      false,
      false,
    ]);
  });

  it('puts a Goal removed in v2 last in v1 (AC-2, D-06-11)', async () => {
    const { user, b } = await twoVersions();

    const items = (await list(user.token)).body.items as Item[];

    expect(idsOf(items[1]!).at(-1)).toBe(b);
  });

  it('keeps version, numbers and confirmedAt after an order-only PUT and shows the new order in both items (AC-1, AC-2, D-06-16)', async () => {
    const { user, a, b, c } = await twoVersions();
    const before = (await list(user.token)).body;
    clock.set(new Date('2026-03-18T12:08:00.000Z'));

    expect(
      (await put(user.token, 2, [entry(c, 40), entry(a, 35)])).status,
    ).toBe(200);
    const after = (await list(user.token)).body;

    expect(after.version).toBe(2);
    const times = (body: { items: Item[] }) =>
      body.items.map((i) => [i.number, i.confirmedAt]);
    expect(times(after)).toEqual(times(before));
    expect((after.items as Item[]).map(idsOf)).toEqual([
      [c, a],
      [c, a, b],
    ]);
  });

  it('carries no priority key anywhere in the body (AC-2, WF-AC-35)', async () => {
    const { user } = await twoVersions();

    const response = await list(user.token);

    expect(JSON.stringify(response.body)).not.toMatch(/priority/i);
    const item = (response.body.items as Item[])[0]!;
    expect(Object.keys(item).sort()).toEqual([
      'confirmedAt',
      'current',
      'goals',
      'needsReview',
      'needsReviewReasons',
      'number',
      'original',
      'totalPlannedAttention',
      'unallocated',
    ]);
    expect(Object.keys(item.goals[0]!).sort()).toEqual([
      'archived',
      'causesNeedsReview',
      'completed',
      'goalId',
      'name',
      'plannedAttention',
      'project',
    ]);
  });

  it('answers 200 version 0 and no items with the week and its zone for No Confirmed Plan, creating nothing (AC-3)', async () => {
    const user = await seeded();

    const response = await list(user.token);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({
      weekStart: W,
      timeZone: 'UTC',
      version: 0,
      items: [],
    });
    expect(await planRowsOf(user.workspaceId)).toEqual({
      plans: [],
      versions: [],
      versionGoals: [],
      positions: [],
    });
    expect(await weekRowsOf(user.workspaceId)).toEqual([]);
  });

  it('answers an empty list, never 403 or 404, to a user of another Workspace for the same Monday (AC-3, NFR-002)', async () => {
    const { user: owner } = await twoVersions();
    expect(owner.token).toBeTruthy();
    const other = await seeded(1);

    const response = await list(other.token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      weekStart: W,
      timeZone: 'UTC',
      version: 0,
      items: [],
    });
  });

  it.each([
    ['a past Monday', '2026-03-02'],
    ['a future Monday', '2026-03-30'],
    ['a far-future Monday', '2099-01-05'],
  ])('answers 200 for %s (AC-4)', async (_name, week) => {
    const user = await seeded();

    const response = await list(user.token, week);

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ weekStart: week, version: 0 });
  });

  it.each([
    ['no token', undefined],
    ['a garbage token', 'garbage'],
  ])('answers 401 session_invalid with %s (AC-4)', async (_name, token) => {
    const response = await list(token);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ code: 'session_invalid' });
  });

  it.each([
    ['a date that is not a Monday', '2026-03-17'],
    ['a malformed date', '2026-3-16'],
    ['text', 'tomorrow'],
  ])('answers 400 validation_failed for %s (AC-4)', async (_name, week) => {
    const user = await seeded(1);

    const response = await list(user.token, week);

    expect(response.status).toBe(400);
    expect(response.body.code).toBe('validation_failed');
    expect(Object.keys(response.body.fieldErrors)).toEqual(['week']);
  });
});
