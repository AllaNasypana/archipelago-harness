import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { weekRowsOf } from './support/week-fixtures.js';
import { planRowsOf, seedGoals } from './support/weekly-plan-fixtures.js';

const PLANS = '/api/v1/focus/plans';
const START = new Date('2026-03-18T12:00:00.000Z');
const C = '2026-03-16';
const CARRIED_AT = '2026-03-18T12:10:56.789Z';

describe('GET /api/v1/focus/plans/{week}/carry-forward (e2e, US-06-09-api)', () => {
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

  const carry = (token: string | undefined, week: string) =>
    getWith(app, `${PLANS}/${week}/carry-forward`, token);

  /** Confirms with the clock inside `week` (a past week is plannable only then); restores it. */
  async function confirmIn(
    token: string,
    week: string,
    goals: { goalId: string; plannedAttention: number }[],
    at: Date = START,
  ) {
    clock.set(at);
    try {
      const response = await request(app.getHttpServer())
        .post(`${PLANS}/${week}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ version: 0, goals });
      expect(response.status).toBe(201);
    } finally {
      clock.set(START);
    }
  }

  async function seeded(
    count = 3,
    entries?: { timeZone: string; effectiveFromWeek: string }[],
  ): Promise<WeekCaller & { goalIds: string[]; projectId: string }> {
    const user = await weekCaller(app, entries);
    const { goalIds, projectId } = await seedGoals(user.workspaceId, count);
    return { ...user, goalIds, projectId };
  }

  const tablesOf = async (workspaceId: string) => ({
    plans: await planRowsOf(workspaceId),
    weeks: await weekRowsOf(workspaceId),
  });

  describe('a carried plan (AC-1, AC-3, AC-4)', () => {
    it('answers the preceding plan with exactly its keys, Goals in plan order [c, a, b], live names and flags, no-store, and changes no row (AC-1, AC-3, AC-4)', async () => {
      const user = await seeded();
      const [a, b, c] = user.goalIds as [string, string, string];
      await db().query(`UPDATE app.goals SET name = 'Run' WHERE id = $1`, [c]);
      await confirmIn(
        user.token,
        C,
        [
          { goalId: c, plannedAttention: 40 },
          { goalId: a, plannedAttention: 30 },
          { goalId: b, plannedAttention: 20 },
        ],
        new Date(CARRIED_AT),
      );
      await db().query(
        `UPDATE app.goals SET status = 'completed'::app.goal_status WHERE id = $1`,
        [a],
      );
      await db().query(
        `UPDATE app.goals SET archived_at = now() WHERE id = $1`,
        [b],
      );
      const before = await tablesOf(user.workspaceId);
      const project = { id: user.projectId, name: 'Health', archived: false };

      const response = await carry(user.token, '2026-03-23');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        weekStart: C,
        timeZone: 'UTC',
        plan: {
          version: 1,
          originalVersion: 1,
          confirmedAt: CARRIED_AT,
          goals: [
            {
              goalId: c,
              plannedAttention: 40,
              name: 'Run',
              completed: false,
              archived: false,
              project,
              causesNeedsReview: false,
            },
            {
              goalId: a,
              plannedAttention: 30,
              name: 'Goal 1',
              completed: true,
              archived: false,
              project,
              causesNeedsReview: true,
            },
            {
              goalId: b,
              plannedAttention: 20,
              name: 'Goal 2',
              completed: false,
              archived: true,
              project,
              causesNeedsReview: true,
            },
          ],
          totalPlannedAttention: 90,
          unallocated: 10,
          needsReview: true,
          needsReviewReasons: ['unallocated', 'inactive_goals'],
        },
      });
      expect(Object.keys(response.body).sort()).toEqual([
        'plan',
        'timeZone',
        'weekStart',
      ]);
      expect(Object.keys(response.body.plan).sort()).toEqual([
        'confirmedAt',
        'goals',
        'needsReview',
        'needsReviewReasons',
        'originalVersion',
        'totalPlannedAttention',
        'unallocated',
        'version',
      ]);
      expect(await tablesOf(user.workspaceId)).toEqual(before);
    });

    it('answers a Goal under an archived Project with its stored allocation, refusing nothing (AC-3)', async () => {
      const user = await seeded(0);
      const old = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Old',
        nameKey: 'old',
        priority: 2,
      });
      const legacy = await insertGoal({
        workspaceId: user.workspaceId,
        projectId: old,
        name: 'Legacy',
        nameKey: 'legacy',
        priority: 2,
      });
      await confirmIn(user.token, C, [
        { goalId: legacy, plannedAttention: 70 },
      ]);
      await db().query(
        `UPDATE app.projects SET archived_at = now() WHERE id = $1`,
        [old],
      );

      const response = await carry(user.token, '2026-03-23');

      expect(response.status).toBe(200);
      expect(response.body.plan.goals).toEqual([
        {
          goalId: legacy,
          plannedAttention: 70,
          name: 'Legacy',
          completed: false,
          archived: false,
          project: { id: old, name: 'Old', archived: true },
          causesNeedsReview: true,
        },
      ]);
    });

    it('carries the zone of the preceding week for a Workspace in Europe/Kyiv (AC-1)', async () => {
      const user = await seeded(1, [
        { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2000-01-03' },
      ]);
      await confirmIn(user.token, C, [
        { goalId: user.goalIds[0]!, plannedAttention: 50 },
      ]);

      const response = await carry(user.token, '2026-03-23');

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        weekStart: C,
        timeZone: 'Europe/Kyiv',
      });
      expect(response.body.plan).not.toBeNull();
    });

    it('carries the Current version only, never an older one, from the current week to the next-but-four (AC-1, AC-5)', async () => {
      const user = await seeded(1);
      await confirmIn(user.token, '2026-04-06', [
        { goalId: user.goalIds[0]!, plannedAttention: 50 },
      ]);

      const response = await carry(user.token, '2026-04-13');

      expect(response.status).toBe(200);
      expect(response.body.weekStart).toBe('2026-04-06');
      expect(response.body.plan).toMatchObject({ version: 1 });
    });

    it('carries into the current week the plan of the week before it, confirmed while that week was current (AC-1, AC-5)', async () => {
      const user = await seeded(1);
      await confirmIn(
        user.token,
        '2026-03-09',
        [{ goalId: user.goalIds[0]!, plannedAttention: 50 }],
        new Date('2026-03-11T12:00:00.000Z'),
      );

      const response = await carry(user.token, C);

      expect(response.status).toBe(200);
      expect(response.body.weekStart).toBe('2026-03-09');
      expect(response.body.plan).toMatchObject({ version: 1 });
    });
  });

  describe('nothing to carry (AC-2, AC-5, AC-6)', () => {
    it('answers plan null with the preceding Monday and its zone when that week has no plan, even if an older week has one (AC-2)', async () => {
      const user = await seeded(1, [
        { timeZone: 'Europe/Kyiv', effectiveFromWeek: '2000-01-03' },
      ]);
      await confirmIn(
        user.token,
        '2026-03-02',
        [{ goalId: user.goalIds[0]!, plannedAttention: 50 }],
        new Date('2026-03-04T12:00:00.000Z'),
      );
      const before = await tablesOf(user.workspaceId);

      const response = await carry(user.token, '2026-03-23');

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(response.body).toEqual({
        weekStart: C,
        timeZone: 'Europe/Kyiv',
        plan: null,
      });
      expect(await tablesOf(user.workspaceId)).toEqual(before);
    });

    it.each([
      ['planned (current + 1, current planned)', '2026-03-23', '2026-03-16'],
      ['current + 5 (current + 4 planned)', '2026-04-20', '2026-04-13'],
    ])(
      'answers 200 plan null for %s, never 409 or 422 (AC-5)',
      async (_name, week, source) => {
        const user = await seeded(1);
        const goals = [{ goalId: user.goalIds[0]!, plannedAttention: 50 }];
        await confirmIn(user.token, source, goals);
        if (week === '2026-03-23') await confirmIn(user.token, week, goals);
        const before = await tablesOf(user.workspaceId);

        const response = await carry(user.token, week);

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
          weekStart: source,
          timeZone: 'UTC',
          plan: null,
        });
        expect(await tablesOf(user.workspaceId)).toEqual(before);
      },
    );

    it('answers 200 plan null for a past week even though the week before it has a plan (AC-5)', async () => {
      const user = await seeded(1);
      await confirmIn(
        user.token,
        '2026-03-02',
        [{ goalId: user.goalIds[0]!, plannedAttention: 50 }],
        new Date('2026-03-04T12:00:00.000Z'),
      );

      const response = await carry(user.token, '2026-03-09');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        weekStart: '2026-03-02',
        timeZone: 'UTC',
        plan: null,
      });
    });

    it('answers plan null for my week when only another Workspace planned the preceding Monday, never 403 (AC-6, NFR-002)', async () => {
      const owner = await seeded(1);
      const other = await seeded(1);
      await confirmIn(owner.token, C, [
        { goalId: owner.goalIds[0]!, plannedAttention: 60 },
      ]);

      const response = await carry(other.token, '2026-03-23');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        weekStart: C,
        timeZone: 'UTC',
        plan: null,
      });
    });
  });

  describe('request errors (AC-6)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-6)', async (_name, token) => {
      const response = await carry(token, '2026-03-23');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it.each([
      ['a date that is not a Monday', '2026-03-17', 'monday'],
      ['a malformed date', '2026-3-16', 'calendar_date'],
      ['a date above the bound', '9999-12-27', 'calendar_date'],
      ['text', 'tomorrow', 'calendar_date'],
    ])(
      'answers 400 with exactly week: %s for %s (AC-6)',
      async (_name, week, code) => {
        const user = await seeded(1);

        const response = await carry(user.token, week);

        expect(response.status).toBe(400);
        expect(response.body.code).toBe('validation_failed');
        expect(response.body.fieldErrors).toEqual({ week: [code] });
      },
    );
  });
});
