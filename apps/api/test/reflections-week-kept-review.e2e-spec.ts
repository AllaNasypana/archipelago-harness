import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { accountRowsOf, addWeekData } from './support/account-rows.js';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  insertGoalTransition,
  insertProgressEvent,
} from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertAnswers } from './support/reflection-answers-fixtures.js';
import { insertKeptGoals } from './support/reflection-goals-fixtures.js';
import {
  confirmationOf,
  confirmIn,
  getWith,
  weekCaller,
  type WeekCaller,
} from './support/week-e2e.js';
import { finalizeWeek, insertWeek } from './support/week-fixtures.js';
import {
  insertPlanVersion,
  seedGoals,
} from './support/weekly-plan-fixtures.js';

// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.123Z');
const PREVIOUS = '2026-03-09';
const PAST = '2026-03-02';
const IN_PAST = '2026-03-03';

interface Named {
  goalId: string;
  name: string;
  completed: boolean;
  archived: boolean;
  project: { id: string; name: string; archived: boolean };
}
interface Review {
  status: string;
  finalizedAt: string | null;
  reviewVersion: string;
  attention: {
    goals: Named[];
    original: { goals: Named[] } | null;
  };
  progress: Named[];
  weeklyAttention: Named[];
}

interface Seeded extends WeekCaller {
  projectId: string;
}
interface PlannedWeek extends Seeded {
  /** In both plan versions, with time. */
  timed: string;
  /** In both plan versions, without time. */
  idle: string;
  /** In the Original alone, without time. */
  dropped: string;
  /** Outside the plan, with time. */
  outside: string;
  /** Outside the plan, with only a Progress Event. */
  eventOnly: string;
}
interface UnplannedWeek extends Seeded {
  timed: string;
  eventOnly: string;
}

describe('the review of a finalized week is kept (e2e, US-08-10-api)', () => {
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

  beforeEach(() => clock.set(START));
  afterEach(cleanIdentity);

  const call = async (
    user: WeekCaller,
    method: 'post' | 'patch' | 'put',
    path: string,
    body?: object,
  ) => {
    const response = await request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send(body);
    expect(response.status, `${method} ${path}`).toBe(200);
    return response.body as unknown;
  };

  async function get<T>(user: WeekCaller, path: string): Promise<T> {
    const response = await getWith(app, `/api/v1${path}`, user.token);
    expect(response.status).toBe(200);
    return response.body as T;
  }

  const reviewOf = (user: WeekCaller, week = PAST) =>
    get<Review>(user, `/reflections/weeks/${week}`);
  const bothOf = async (user: WeekCaller, week = PAST) => ({
    review: await reviewOf(user, week),
    answers: await get<object>(user, `/reflections/weeks/${week}/answers`),
  });

  interface GoalBody {
    name: string;
    status: string;
    archived: boolean;
    progress: number;
    priority: string;
    version: number;
  }
  interface ProjectBody {
    name: string;
    status: string;
    priority: string;
    version: number;
  }
  const goalOf = (user: WeekCaller, id: string) =>
    get<GoalBody>(user, `/goals/${id}`);
  const projectOf = (user: Seeded) =>
    get<ProjectBody>(user, `/projects/${user.projectId}`);

  const renameGoal = async (user: WeekCaller, id: string, name: string) => {
    const { priority, version } = await goalOf(user, id);
    await call(user, 'patch', `/goals/${id}`, { name, priority, version });
  };
  const renameProject = async (user: Seeded, name: string) => {
    const { priority, version } = await projectOf(user);
    await call(user, 'patch', `/projects/${user.projectId}`, {
      name,
      priority,
      version,
    });
  };
  const goalAction = (user: WeekCaller, id: string, action: string) =>
    call(user, 'post', `/goals/${id}/${action}`);
  const projectAction = (user: Seeded, action: string) =>
    call(user, 'post', `/projects/${user.projectId}/${action}`);
  const reachFull = (id: string) =>
    db().query('UPDATE app.goals SET progress = 100 WHERE id = $1', [id]);

  async function seeded(count: number) {
    const user = await weekCaller(app);
    const { projectId, goalIds } = await seedGoals(user.workspaceId, count);
    return { user: { ...user, projectId }, goalIds };
  }

  const track = (user: WeekCaller, goalId: string, date = IN_PAST) =>
    insertContribution({ workspaceId: user.workspaceId, goalId, date });

  async function plannedWeek(): Promise<PlannedWeek> {
    const { user, goalIds } = await seeded(5);
    const [timed, idle, dropped, outside, eventOnly] = goalIds as [
      string,
      string,
      string,
      string,
      string,
    ];
    const entry = (goalId: string) => ({ goalId, plannedAttention: 20 });
    await confirmIn(app, clock, user.token, PAST, [
      entry(timed),
      entry(idle),
      entry(dropped),
    ]);
    await insertPlanVersion({
      workspaceId: user.workspaceId,
      weekStart: PAST,
      number: 2,
      confirmedAt: START,
      goals: [entry(timed), entry(idle)],
    });
    await track(user, timed);
    await track(user, outside);
    await progressed(user, eventOnly);
    await insertAnswers({ workspaceId: user.workspaceId, weekStart: PAST });
    return { ...user, timed, idle, dropped, outside, eventOnly };
  }

  const progressed = (user: WeekCaller, goalId: string) =>
    insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId,
      previousProgress: 0,
      newProgress: 10,
      occurredAt: new Date('2026-03-04T12:00:00.000Z'),
    });

  async function unplannedWeek(): Promise<UnplannedWeek> {
    const { user, goalIds } = await seeded(2);
    const [timed, eventOnly] = goalIds as [string, string];
    await track(user, timed);
    await progressed(user, eventOnly);
    await insertAnswers({ workspaceId: user.workspaceId, weekStart: PAST });
    return { ...user, timed, eventOnly };
  }

  const finalize = async (
    user: WeekCaller,
    confirmation?: object,
    week = PAST,
  ) =>
    call(
      user,
      'post',
      `/reflections/weeks/${week}/finalize`,
      confirmation ?? (await confirmationOf(app, user, week)),
    );

  interface Operation {
    /** The start state, made before the finalization. */
    before?: (user: PlannedWeek) => Promise<unknown>;
    run: (user: PlannedWeek) => Promise<unknown>;
    /** The operation took effect, by the Goal's or Project's own read. */
    effect: (user: PlannedWeek) => Promise<void>;
  }

  async function expectUnchangedBy({ before, run, effect }: Operation) {
    const user = await plannedWeek();
    await before?.(user);
    await finalize(user);
    const kept = await bothOf(user);
    expect(kept.review.status).toBe('finalized');

    await run(user);

    await effect(user);
    expect(await bothOf(user)).toEqual(kept);
  }

  const projectIs = (expected: object) => async (user: PlannedWeek) =>
    expect(await projectOf(user)).toMatchObject(expected);
  const goalIs = (expected: object) => async (user: PlannedWeek) =>
    expect(await goalOf(user, user.timed)).toMatchObject(expected);

  it.each<[string, Operation]>([
    [
      'gets a new name',
      {
        run: (user) => renameProject(user, 'Fitness'),
        effect: projectIs({ name: 'Fitness' }),
      },
    ],
    [
      'is archived',
      {
        run: (user) => projectAction(user, 'archive'),
        effect: projectIs({ status: 'archived' }),
      },
    ],
    [
      'is restored',
      {
        before: (user) => projectAction(user, 'archive'),
        run: (user) => projectAction(user, 'restore'),
        effect: projectIs({ status: 'active' }),
      },
    ],
  ])(
    'reads a finalized week as before when its Project %s (AC-1)',
    async (_name, operation) => {
      await expectUnchangedBy(operation);
    },
  );

  it.each<[string, Operation]>([
    [
      'gets a new name',
      {
        run: (user) => renameGoal(user, user.timed, 'Sprint'),
        effect: goalIs({ name: 'Sprint' }),
      },
    ],
    [
      'is archived',
      {
        run: (user) => goalAction(user, user.timed, 'archive'),
        effect: goalIs({ archived: true }),
      },
    ],
    [
      'is completed at 100%',
      {
        before: (user) => reachFull(user.timed),
        run: (user) => goalAction(user, user.timed, 'complete'),
        effect: goalIs({ status: 'completed' }),
      },
    ],
    [
      'is restored',
      {
        before: (user) => goalAction(user, user.timed, 'archive'),
        run: (user) => goalAction(user, user.timed, 'restore'),
        effect: goalIs({ archived: false }),
      },
    ],
    [
      'is reopened',
      {
        before: async (user) => {
          await reachFull(user.timed);
          await goalAction(user, user.timed, 'complete');
        },
        run: (user) => goalAction(user, user.timed, 'reopen'),
        effect: goalIs({ status: 'active' }),
      },
    ],
    [
      'gets a new progress in the current week',
      {
        run: async (user) => {
          const { version } = await goalOf(user, user.timed);
          await call(user, 'patch', `/goals/${user.timed}/progress`, {
            progress: 70,
            version,
          });
        },
        effect: goalIs({ progress: 70 }),
      },
    ],
  ])(
    'reads a finalized week as before when a Goal of it %s (AC-2)',
    async (_name, operation) => {
      await expectUnchangedBy(operation);
    },
  );

  const nameOf = (goals: Named[] | undefined, goalId: string) =>
    goals?.find((goal) => goal.goalId === goalId)?.name;

  const namesById = async (user: WeekCaller) => {
    const rows = await db().query<{ id: string; name: string }>(
      'SELECT id, name FROM app.goals WHERE workspace_id = $1',
      [user.workspaceId],
    );
    return new Map(rows.rows.map((row) => [row.id, row.name]));
  };

  it('keeps the old names in every place of a week with a plan, the dropped Goal included (AC-1, AC-2)', async () => {
    const user = await plannedWeek();
    const { timed, idle, dropped, outside, eventOnly } = user;
    const names = await namesById(user);
    await finalize(user);
    const kept = await bothOf(user);

    await renameProject(user, 'Fitness');
    const all = [timed, idle, dropped, outside, eventOnly];
    for (const [index, id] of all.entries()) {
      await renameGoal(user, id, `Renamed ${index}`);
    }

    const after = await bothOf(user);
    expect(after).toEqual(kept);
    expect(nameOf(after.review.attention.original?.goals, dropped)).toBe(
      names.get(dropped),
    );
    expect(nameOf(after.review.progress, dropped)).toBeUndefined();
    expect(nameOf(after.review.progress, eventOnly)).toBe(names.get(eventOnly));
  });

  it('keeps the dropped and the outside Event-only Goal as confirmed when both are archived (US-08-14-api AC-4)', async () => {
    const user = await plannedWeek();
    const { dropped, eventOnly } = user;
    await finalize(user);
    const kept = await bothOf(user);

    for (const id of [dropped, eventOnly]) {
      await goalAction(user, id, 'archive');
      expect(await goalOf(user, id)).toMatchObject({ archived: true });
    }

    const after = await bothOf(user);
    expect(after).toEqual(kept);
    expect(after.review.attention.original?.goals).toContainEqual(
      expect.objectContaining({ goalId: dropped, archived: false }),
    );
    expect(nameOf(after.review.progress, dropped)).toBeUndefined();
    expect(after.review.progress).toContainEqual(
      expect.objectContaining({ goalId: eventOnly, archived: false }),
    );
  });

  it('keeps the old names in every place of a week without a plan, the Event-only Goal included (AC-1, AC-2)', async () => {
    const user = await unplannedWeek();
    const names = await namesById(user);
    await finalize(user);
    const kept = await bothOf(user);

    await renameProject(user, 'Fitness');
    await renameGoal(user, user.timed, 'Sprint');
    await renameGoal(user, user.eventOnly, 'Dive');

    const after = await bothOf(user);
    expect(after).toEqual(kept);
    expect(nameOf(after.review.progress, user.eventOnly)).toBe(
      names.get(user.eventOnly),
    );
  });

  it('shows the new values for the pending one of two past weeks and keeps the finalized one (AC-3)', async () => {
    const { user, goalIds } = await seeded(1);
    const [goalId] = goalIds as [string];
    await track(user, goalId);
    await track(user, goalId, '2026-03-10');
    await finalize(user);
    const kept = await bothOf(user);

    await renameGoal(user, goalId, 'Sprint');
    await goalAction(user, goalId, 'archive');
    await renameProject(user, 'Fitness');

    const pending = await reviewOf(user, PREVIOUS);
    const live = {
      goalId,
      name: 'Sprint',
      archived: true,
      project: { name: 'Fitness' },
    };
    expect(pending.status).toBe('pending');
    expect(pending.attention.goals).toMatchObject([live]);
    expect(pending.progress).toMatchObject([live]);
    expect(pending.weeklyAttention).toMatchObject([live]);
    expect(await bothOf(user)).toEqual(kept);
  });

  it('changes no Goal, Project, Progress Event, Contribution or plan when a week is reviewed, saved and finalized (AC-4)', async () => {
    const { user, goalIds } = await seeded(1);
    const [goalId] = goalIds as [string];
    await addWeekData({ ...user, goalId }, PAST);
    await insertGoalTransition({
      workspaceId: user.workspaceId,
      goalId,
      kind: 'archived',
      occurredAt: new Date('2026-02-25T10:00:00.000Z'),
    });
    const tables = [
      'goals',
      'goal_transitions',
      'goal_progress_events',
      'projects',
      'contributions',
      'weekly_plans',
      'weekly_plan_versions',
      'weekly_plan_version_goals',
      'weekly_plan_goal_positions',
    ];
    const unchanged = async () => {
      const rows = await accountRowsOf(user.workspaceId);
      return Object.fromEntries(tables.map((table) => [table, rows[table]]));
    };
    const before = await unchanged();
    for (const table of tables) {
      expect(before[table]?.length, table).toBeGreaterThan(0);
    }

    await reviewOf(user);
    await call(user, 'put', `/reflections/weeks/${PAST}/answers`, {
      version: 1,
      wentWell: 'Well',
      didNotGoAsPlanned: '',
      willChangeNextWeek: '',
    });
    await finalize(user);

    expect(await unchanged()).toEqual(before);
  });

  /** The review without the three fields that a finalization changes. */
  const figuresOf = (review: Review) => {
    const {
      status: _status,
      finalizedAt: _finalizedAt,
      reviewVersion: _reviewVersion,
      ...figures
    } = review;
    return figures;
  };

  async function expectSameAfterFinalizing(user: WeekCaller) {
    const confirmation = await confirmationOf(app, user, PAST);
    const confirmed = await reviewOf(user);

    await finalize(user, confirmation);

    const finalized = await reviewOf(user);
    expect(finalized.status).toBe('finalized');
    expect(figuresOf(finalized)).toEqual(figuresOf(confirmed));
    return [confirmed, finalized] as const;
  }

  it('shows after Finalize the confirmed review of a week with a plan, a completed and an archived Goal (AC-5)', async () => {
    const user = await plannedWeek();
    await reachFull(user.timed);
    await goalAction(user, user.timed, 'complete');
    await goalAction(user, user.idle, 'archive');

    for (const review of await expectSameAfterFinalizing(user)) {
      expect(review.attention.original?.goals).toContainEqual(
        expect.objectContaining({ goalId: user.dropped }),
      );
      expect(nameOf(review.progress, user.dropped)).toBeUndefined();
      expect(review.progress).toContainEqual(
        expect.objectContaining({ goalId: user.eventOnly }),
      );
    }
  });

  it('shows after Finalize the confirmed review of a week without a plan, a completed and an archived Goal (AC-5)', async () => {
    const user = await unplannedWeek();
    await reachFull(user.timed);
    await goalAction(user, user.timed, 'complete');
    await goalAction(user, user.eventOnly, 'archive');

    await expectSameAfterFinalizing(user);
  });

  it('keeps what was kept when Finalize is repeated after a rename (AC-6)', async () => {
    const user = await plannedWeek();
    const confirmation = await confirmationOf(app, user, PAST);
    const first = await finalize(user, confirmation);
    const kept = await bothOf(user);
    await renameGoal(user, user.timed, 'Sprint');
    const keptRows = async () =>
      (await accountRowsOf(user.workspaceId)).reflection_goals ?? [];
    const rows = await keptRows();
    expect(rows.length).toBeGreaterThan(0);
    const revision = await get(user, '/workspace/revision');
    clock.set(new Date(START.getTime() + 60_000));

    const repeat = await finalize(user, confirmation);

    expect(repeat).toEqual(first);
    expect(await keptRows()).toEqual(rows);
    expect(await get(user, '/workspace/revision')).toEqual(revision);
    expect(await bothOf(user)).toEqual(kept);
  });

  /** The review of a week finalized by SQL with kept values of `kept` only, then of `rest` too. */
  async function expectRefusedWithout(
    user: WeekCaller,
    kept: string[],
    rest: string[],
  ) {
    const keep = (goalIds: string[]) =>
      insertKeptGoals({
        workspaceId: user.workspaceId,
        weekStart: PAST,
        goalIds,
      });
    const read = () =>
      getWith(app, `/api/v1/reflections/weeks/${PAST}`, user.token);
    await keep(kept);

    const response = await read();

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ code: 'internal_error' });
    // With the missing ones kept the week reads: they alone were the cause.
    await keep(rest);
    expect((await read()).status).toBe(200);
  }

  it.each<
    [string, (keyof PlannedWeek & ('timed' | 'dropped' | 'eventOnly'))[] | null]
  >([
    ['any Goal of the review', null],
    ['the planned Goal with time', ['timed']],
    ['the dropped Goal', ['dropped']],
    ['the outside Event-only Goal', ['eventOnly']],
  ])(
    'answers 500 for a finalized week with no kept values of %s (AC-7)',
    async (_name, missing) => {
      const user = await plannedWeek();
      await finalizeWeek(user.workspaceId, PAST);
      const { timed, idle, dropped, outside, eventOnly } = user;
      const all = [timed, idle, dropped, outside, eventOnly];
      const rest = missing?.map((key) => user[key]) ?? all;

      await expectRefusedWithout(
        user,
        all.filter((id) => !rest.includes(id)),
        rest,
      );
    },
  );

  it('answers 500 for a finalized week without a plan with no kept values of the Event-only Goal (AC-7)', async () => {
    const user = await unplannedWeek();
    await insertWeek(user.workspaceId, PAST, true);

    await expectRefusedWithout(user, [user.timed], [user.eventOnly]);
  });

  it('answers 200 with empty lists for a finalized week that shows no Goal (AC-7)', async () => {
    const user = await weekCaller(app);
    await finalize(user);

    expect(await reviewOf(user)).toMatchObject({
      status: 'finalized',
      attention: { goals: [], original: null, current: null },
      progress: [],
      weeklyAttention: [],
    });
  });

  it('shows the new name in the attention of a finalized week, which stays live (AC-2, D-08-02)', async () => {
    const user = await plannedWeek();
    await finalize(user);

    await renameGoal(user, user.timed, 'Sprint');

    const attention = await get<{ goals: Named[] }>(
      user,
      `/analytics/weeks/${PAST}/attention`,
    );
    expect(nameOf(attention.goals, user.timed)).toBe('Sprint');
  });
});
