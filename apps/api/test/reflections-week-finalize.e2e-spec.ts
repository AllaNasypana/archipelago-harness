import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { accountRowsOf, addWeekData } from './support/account-rows.js';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import {
  answersRowsOf,
  insertAnswers,
} from './support/reflection-answers-fixtures.js';
import {
  ANY_CONFIRMATION,
  confirmationOf,
  getWith,
  weekCaller,
  type WeekCaller,
} from './support/week-e2e.js';
import { insertWeek, weekTimesOf } from './support/week-fixtures.js';

// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.123Z');
const OLDER = '2026-03-02';
const PAST = '2026-03-09';
const CURRENT = '2026-03-16';
const BEFORE_FIRST = '2026-02-23';
const HISTORY = [{ timeZone: 'UTC', effectiveFromWeek: OLDER }];

const finalizedPast = {
  weekStart: PAST,
  weekEnd: '2026-03-15',
  timeZone: 'UTC',
  status: 'finalized',
  finalizedAt: START.toISOString(),
};

describe('POST /api/v1/reflections/weeks/{week}/finalize (e2e, US-08-08-api)', () => {
  let app: INestApplication;
  const clock = new FakeClock(START);

  beforeAll(async () => {
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(async () => {
    clock.set(START);
    await cleanIdentity();
  });

  const user = () => weekCaller(app, HISTORY);
  const finalize = (token: string | undefined, week: string, body?: object) => {
    const call = request(app.getHttpServer()).post(
      '/api/v1/reflections/weeks/' + week + '/finalize',
    );
    if (token) void call.set('Authorization', 'Bearer ' + token);
    return body ? call.send(body) : call;
  };

  /** A read that must be accepted; answers its body. */
  async function get(caller: WeekCaller, path: string): Promise<unknown> {
    const response = await getWith(app, '/api/v1' + path, caller.token);
    expect(response.status).toBe(200);
    return response.body as unknown;
  }
  const revisionOf = (caller: WeekCaller) => get(caller, '/workspace/revision');
  const overviewItem = async (caller: WeekCaller, week: string) => {
    const body = (await get(caller, '/reflections/weeks')) as {
      items: { weekStart: string; status: string }[];
    };
    return body.items.find((item) => item.weekStart === week);
  };
  const answersOf = (caller: WeekCaller, week: string) =>
    get(caller, '/reflections/weeks/' + week + '/answers');

  const seedGoal = async (workspaceId: string) => {
    const projectId = await insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 20,
    });
    return { projectId, goalId };
  };

  describe('a pending past week (AC-1, AC-3)', () => {
    it('answers the finalized week as the overview gives it and keeps its answers (AC-1)', async () => {
      const caller = await user();
      await insertAnswers({
        workspaceId: caller.workspaceId,
        weekStart: PAST,
      });
      const rows = await answersRowsOf(caller.workspaceId);
      const read = await answersOf(caller, PAST);
      const revision = await revisionOf(caller);
      const confirmation = await confirmationOf(app, caller, PAST);

      const response = await finalize(caller.token, PAST, confirmation);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(finalizedPast);
      expect(await overviewItem(caller, PAST)).toEqual(response.body);
      expect(await weekTimesOf(caller.workspaceId)).toEqual([
        { week_start: PAST, finalized_at: START },
      ]);
      expect(await answersRowsOf(caller.workspaceId)).toEqual(rows);
      expect(await answersOf(caller, PAST)).toEqual(read);
      expect(await revisionOf(caller)).not.toEqual(revision);
    });

    it('changes no Goal, Progress Event, Contribution, plan or answers row (AC-1)', async () => {
      const caller = await user();
      const goal = await seedGoal(caller.workspaceId);
      await addWeekData({ ...caller, ...goal }, PAST);
      const unchanged = async () => {
        const {
          weeks: _weeks,
          workspaces: _workspaces,
          reflection_goals: _keptGoals,
          ...rows
        } = await accountRowsOf(caller.workspaceId);
        return rows;
      };
      const before = await unchanged();
      for (const table of [
        'goals',
        'goal_progress_events',
        'contributions',
        'weekly_plans',
        'weekly_plan_versions',
        'reflection_answers',
      ]) {
        expect(before[table]?.length, table).toBeGreaterThan(0);
      }
      const confirmation = await confirmationOf(app, caller, PAST);

      const response = await finalize(caller.token, PAST, confirmation);

      expect(response.status).toBe(200);
      expect(await unchanged()).toEqual(before);
    });

    it('refuses a confirmation with an unknown field and stores nothing (US-08-09-api AC-7)', async () => {
      const caller = await user();
      const confirmation = await confirmationOf(app, caller, PAST);

      const response = await finalize(caller.token, PAST, {
        ...confirmation,
        unknown: 'x',
      });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { unknown: ['whitelist_validation'] },
      });
      expect(await weekTimesOf(caller.workspaceId)).toEqual([]);
    });

    it('finalizes a bare week with an older one still pending, then the older one (AC-3)', async () => {
      const caller = await user();
      const confirmation = await confirmationOf(app, caller, PAST);

      const response = await finalize(caller.token, PAST, confirmation);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(finalizedPast);
      expect(await answersRowsOf(caller.workspaceId)).toEqual([]);
      expect(await answersOf(caller, PAST)).toEqual({
        wentWell: '',
        didNotGoAsPlanned: '',
        willChangeNextWeek: '',
        version: 0,
      });
      expect(await overviewItem(caller, OLDER)).toMatchObject({
        status: 'pending',
      });

      const older = await finalize(
        caller.token,
        OLDER,
        await confirmationOf(app, caller, OLDER),
      );

      expect(older.status).toBe(200);
      expect(older.body).toMatchObject({
        weekStart: OLDER,
        status: 'finalized',
      });
    });
  });

  it('answers a repeat with the first status and time and writes nothing (AC-4)', async () => {
    const caller = await user();
    const confirmation = await confirmationOf(app, caller, PAST);
    const first = await finalize(caller.token, PAST, confirmation);
    expect(first.status).toBe(200);
    const rows = await weekTimesOf(caller.workspaceId);
    const revision = await revisionOf(caller);
    clock.set(new Date(START.getTime() + 60_000));

    const second = await finalize(caller.token, PAST, confirmation);

    expect(second.status).toBe(200);
    expect(second.body).toEqual(first.body);
    expect(second.body).toEqual(finalizedPast);
    expect(await weekTimesOf(caller.workspaceId)).toEqual(rows);
    expect(await revisionOf(caller)).toEqual(revision);
  });

  describe('a week that cannot be finalized (AC-2)', () => {
    it.each([
      ['the current week', CURRENT, 'week_not_reviewable'],
      ['a future week', '2026-03-23', 'week_not_reviewable'],
      [
        'a week before the first one with a Contribution',
        BEFORE_FIRST,
        'week_not_reviewable',
      ],
      ['no date', 'tomorrow', 'calendar_date'],
      ['a Tuesday', '2026-03-10', 'monday'],
    ])('refuses %s and stores nothing (AC-2)', async (_name, week, rule) => {
      const caller = await user();
      if (week === BEFORE_FIRST) {
        const { goalId } = await seedGoal(caller.workspaceId);
        await insertContribution({
          workspaceId: caller.workspaceId,
          goalId,
          date: '2026-02-24',
        });
      }
      const revision = await revisionOf(caller);

      const response = await finalize(caller.token, week, ANY_CONFIRMATION);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { week: [rule] },
      });
      expect(await weekTimesOf(caller.workspaceId)).toEqual([]);
      expect(await revisionOf(caller)).toEqual(revision);
    });

    it('refuses a finalized week before the first one as not reviewable and keeps its row (AC-2)', async () => {
      const caller = await user();
      await insertWeek(caller.workspaceId, BEFORE_FIRST, true, START);
      const rows = await weekTimesOf(caller.workspaceId);

      const response = await finalize(
        caller.token,
        BEFORE_FIRST,
        ANY_CONFIRMATION,
      );

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: { week: ['week_not_reviewable'] },
      });
      expect(await weekTimesOf(caller.workspaceId)).toEqual(rows);
    });
  });

  it("finalizes only the caller's week (AC-1)", async () => {
    const caller = await user();
    const other = await user();
    const confirmation = await confirmationOf(app, caller, PAST);

    const response = await finalize(caller.token, PAST, confirmation);

    expect(response.status).toBe(200);
    expect(await overviewItem(other, PAST)).toMatchObject({
      status: 'pending',
    });
    expect(await weekTimesOf(other.workspaceId)).toEqual([]);
  });

  it.each([
    ['no token', undefined],
    ['a garbage token', 'garbage'],
  ])(
    'answers 401 session_invalid before the week is validated, with %s (AC-1)',
    async (_name, token) => {
      const response = await finalize(token, '2026-03-10');

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    },
  );

  it('answers 500 internal_error for a Workspace without a timezone entry and stores nothing (AC-5)', async () => {
    const caller = await weekCaller(app, []);

    const response = await finalize(caller.token, PAST, ANY_CONFIRMATION);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'internal_error' });
    expect(await weekTimesOf(caller.workspaceId)).toEqual([]);
  });
});
