import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { accountRowsOf, addWeekData } from './support/account-rows.js';
import { insertContribution } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal, insertProgressEvent } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import {
  ANY_CONFIRMATION,
  confirmationOf,
  confirmIn,
  getWith,
  weekCaller,
  type WeekCaller,
} from './support/week-e2e.js';
import { insertWeek, weekTimesOf } from './support/week-fixtures.js';
import { insertPlanVersion } from './support/weekly-plan-fixtures.js';

// Wednesday: the current week starts on 2026-03-16.
const START = new Date('2026-03-18T12:00:00.123Z');
const PAST = '2026-03-09';
const CURRENT = '2026-03-16';
const IN_PAST = '2026-03-10';
const FINALIZED_AT = new Date('2026-03-16T08:30:15.123Z');

interface Seeded extends WeekCaller {
  projectId: string;
  goalId: string;
}
type Change = (user: Seeded) => Promise<unknown>;

const finalizedPast = {
  weekStart: PAST,
  weekEnd: '2026-03-15',
  timeZone: 'UTC',
  status: 'finalized',
  finalizedAt: START.toISOString(),
};

const sql = (statement: string, id: string) => db().query(statement, [id]);

const newGoal = (user: Seeded, name: string) =>
  insertGoal({
    workspaceId: user.workspaceId,
    projectId: user.projectId,
    name,
    nameKey: name.toLowerCase(),
    priority: 2,
  });

const contribution = (user: Seeded, durationMinutes: number) =>
  insertContribution({
    workspaceId: user.workspaceId,
    goalId: user.goalId,
    date: IN_PAST,
    durationMinutes,
  });

/** A Progress Event on the Thursday of PAST, after those of `addWeekData`. */
const progressed = (user: Seeded, goalId: string) =>
  insertProgressEvent({
    workspaceId: user.workspaceId,
    goalId,
    previousProgress: 20,
    newProgress: 35,
    occurredAt: new Date('2026-03-12T09:00:00.000Z'),
  });

const setDuration = (user: Seeded, minutes: number) =>
  sql(
    `UPDATE app.contributions SET duration_minutes = ${minutes} WHERE workspace_id = $1`,
    user.workspaceId,
  );

const SHOWN_CHANGES: [string, Change][] = [
  ['a Contribution is added', (user) => contribution(user, 15)],
  [
    'a Contribution is deleted',
    (user) =>
      sql(
        'DELETE FROM app.contributions WHERE workspace_id = $1',
        user.workspaceId,
      ),
  ],
  [
    'the date of a Contribution changes',
    (user) =>
      sql(
        "UPDATE app.contributions SET date = '2026-03-13' WHERE workspace_id = $1",
        user.workspaceId,
      ),
  ],
  ['the duration of a Contribution changes', (user) => setDuration(user, 45)],
  [
    'a shown Goal gets a Progress Event',
    (user) => progressed(user, user.goalId),
  ],
  [
    'a plan version is added',
    (user) =>
      insertPlanVersion({
        workspaceId: user.workspaceId,
        weekStart: PAST,
        number: 3,
        confirmedAt: START,
        goals: [{ goalId: user.goalId, plannedAttention: 60 }],
      }),
  ],
  [
    'a Goal is renamed',
    (user) =>
      sql("UPDATE app.goals SET name = 'Sprint' WHERE id = $1", user.goalId),
  ],
  [
    'a Goal is completed',
    (user) =>
      sql(
        "UPDATE app.goals SET status = 'completed' WHERE id = $1",
        user.goalId,
      ),
  ],
  [
    'a Goal is archived',
    (user) =>
      sql(
        'UPDATE app.goals SET archived_at = now() WHERE id = $1',
        user.goalId,
      ),
  ],
  [
    'a Project is renamed',
    (user) =>
      sql(
        "UPDATE app.projects SET name = 'Fitness' WHERE id = $1",
        user.projectId,
      ),
  ],
  [
    'a Project is archived',
    (user) =>
      sql(
        'UPDATE app.projects SET archived_at = now() WHERE id = $1',
        user.projectId,
      ),
  ],
  [
    'a Goal outside the plan gets a Progress Event (US-08-14-api AC-6)',
    async (user) => progressed(user, await newGoal(user, 'Swim')),
  ],
];

/** `before` is made before the review is read, `change` after it; the review shows the same. */
const UNSHOWN_CHANGES: [string, Change, Change][] = [
  [
    'a Contribution gets a note',
    () => Promise.resolve(),
    (user) =>
      sql(
        "UPDATE app.contributions SET note = 'New' WHERE workspace_id = $1",
        user.workspaceId,
      ),
  ],
  [
    'two Contributions of 30 minutes become one of 60',
    (user) => contribution(user, 30),
    async (user) => {
      await sql(
        'DELETE FROM app.contributions WHERE workspace_id = $1',
        user.workspaceId,
      );
      await contribution(user, 60);
    },
  ],
  [
    'a duration is changed and set back',
    () => Promise.resolve(),
    async (user) => {
      await setDuration(user, 45);
      await setDuration(user, 30);
    },
  ],
];

describe('POST /api/v1/reflections/weeks/{week}/finalize, the confirmation (e2e, US-08-09-api)', () => {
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

  afterEach(cleanIdentity);

  const finalize = (token: string, week: string, body?: object) => {
    const call = request(app.getHttpServer())
      .post(`/api/v1/reflections/weeks/${week}/finalize`)
      .set('Authorization', `Bearer ${token}`);
    return body ? call.send(body) : call;
  };

  async function get(caller: WeekCaller, path: string): Promise<unknown> {
    const response = await getWith(app, `/api/v1${path}`, caller.token);
    expect(response.status).toBe(200);
    return response.body as unknown;
  }

  const saveAnswers = async (caller: WeekCaller, version: number) => {
    const response = await request(app.getHttpServer())
      .put(`/api/v1/reflections/weeks/${PAST}/answers`)
      .set('Authorization', `Bearer ${caller.token}`)
      .send({
        version,
        wentWell: 'Well',
        didNotGoAsPlanned: '',
        willChangeNextWeek: '',
      });
    expect(response.status).toBe(200);
    return response.body as unknown;
  };

  /** A user with one Goal and nothing recorded. */
  async function bare(): Promise<Seeded> {
    const caller = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: caller.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goalId = await insertGoal({
      workspaceId: caller.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 20,
    });
    return { ...caller, projectId, goalId };
  }

  /** A user whose PAST week has a plan, time, Progress Events and answers. */
  async function withWeek(): Promise<Seeded> {
    const user = await bare();
    await addWeekData(user, PAST);
    return user;
  }

  /** Finalize with `confirmation` is refused and leaves every row of the Workspace. */
  async function expectRefused(user: WeekCaller, confirmation: object) {
    const rows = await accountRowsOf(user.workspaceId);

    const response = await finalize(user.token, PAST, confirmation);

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ code: 'week_review_changed' });
    expect(await accountRowsOf(user.workspaceId)).toEqual(rows);
    for (const row of await weekTimesOf(user.workspaceId)) {
      expect(row.finalized_at).toBeNull();
    }
  }

  async function expectFinalized(user: WeekCaller, confirmation: object) {
    const response = await finalize(user.token, PAST, confirmation);

    expect(response.status).toBe(200);
    expect(response.body).toEqual(finalizedPast);
  }

  it.each(SHOWN_CHANGES)(
    'refuses a confirmation once %s (AC-1)',
    async (_name, change) => {
      const user = await withWeek();
      const confirmation = await confirmationOf(app, user, PAST);
      await change(user);

      await expectRefused(user, confirmation);
    },
  );

  it('refuses a confirmation once a Progress Event adds a Goal to the review (AC-1)', async () => {
    const user = await bare();
    await contribution(user, 30);
    const other = await newGoal(user, 'Swim');
    const confirmation = await confirmationOf(app, user, PAST);
    await progressed(user, other);

    await expectRefused(user, confirmation);
  });

  it.each([
    ['the first save of the answers', 0],
    ['a later save with the same text', 1],
  ])(
    'refuses a confirmation read before %s and keeps the answers (AC-1)',
    async (_name, version) => {
      const user = await bare();
      if (version > 0) await saveAnswers(user, 0);
      const confirmation = await confirmationOf(app, user, PAST);
      const saved = await saveAnswers(user, version);

      await expectRefused(user, confirmation);

      expect(await get(user, `/reflections/weeks/${PAST}/answers`)).toEqual(
        saved,
      );
    },
  );

  /** A Goal of its own Project, so that no other shown Goal shares a change of it. */
  async function goalApart(user: WeekCaller, name: string) {
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
    });
    return { goalId, projectId };
  }

  /** A planned PAST week with a dropped Goal and an outside Goal that has only an Event. */
  async function withDroppedAndEventOnly() {
    const user = await bare();
    const dropped = await goalApart(user, 'Read');
    const eventOnly = await goalApart(user, 'Swim');
    const entry = (goalId: string) => ({ goalId, plannedAttention: 20 });
    await confirmIn(app, clock, user.token, PAST, [
      entry(user.goalId),
      entry(dropped.goalId),
    ]);
    await insertPlanVersion({
      workspaceId: user.workspaceId,
      weekStart: PAST,
      number: 2,
      confirmedAt: START,
      goals: [entry(user.goalId)],
    });
    await contribution(user, 30);
    await progressed(user, eventOnly.goalId);
    return { ...user, dropped, eventOnly };
  }

  type ApartWeek = Awaited<ReturnType<typeof withDroppedAndEventOnly>>;
  const renamedGoal = "UPDATE app.goals SET name = 'Sprint' WHERE id = $1";
  const completedGoal =
    "UPDATE app.goals SET status = 'completed' WHERE id = $1";
  const archivedGoal = 'UPDATE app.goals SET archived_at = now() WHERE id = $1';

  it.each<[string, (user: ApartWeek) => Promise<unknown>]>([
    [
      'the outside Event-only Goal is renamed',
      (user) => sql(renamedGoal, user.eventOnly.goalId),
    ],
    [
      'the outside Event-only Goal is completed',
      (user) => sql(completedGoal, user.eventOnly.goalId),
    ],
    [
      'the outside Event-only Goal is archived',
      (user) => sql(archivedGoal, user.eventOnly.goalId),
    ],
    [
      'the Project of the outside Event-only Goal alone is archived',
      (user) =>
        sql(
          'UPDATE app.projects SET archived_at = now() WHERE id = $1',
          user.eventOnly.projectId,
        ),
    ],
    [
      'the dropped Goal is renamed',
      (user) => sql(renamedGoal, user.dropped.goalId),
    ],
    [
      'the dropped Goal is completed',
      (user) => sql(completedGoal, user.dropped.goalId),
    ],
    [
      'the dropped Goal is archived',
      (user) => sql(archivedGoal, user.dropped.goalId),
    ],
    [
      'the Project of the dropped Goal alone is renamed',
      (user) =>
        sql(
          "UPDATE app.projects SET name = 'Fitness' WHERE id = $1",
          user.dropped.projectId,
        ),
    ],
  ])(
    'refuses a confirmation of a week with a plan once %s (US-08-14-api AC-6)',
    async (_name, change) => {
      const user = await withDroppedAndEventOnly();
      const confirmation = await confirmationOf(app, user, PAST);
      await change(user);

      await expectRefused(user, confirmation);
    },
  );

  it('stores nothing with a refusal, a week row included (AC-1)', async () => {
    const user = await bare();
    await contribution(user, 30);
    const confirmation = await confirmationOf(app, user, PAST);
    await sql(
      "UPDATE app.goals SET name = 'Sprint' WHERE id = $1",
      user.goalId,
    );
    const revision = await get(user, '/workspace/revision');

    await expectRefused(user, confirmation);

    expect(await weekTimesOf(user.workspaceId)).toEqual([]);
    expect(await get(user, '/workspace/revision')).toEqual(revision);
    const overview = (await get(user, '/reflections/weeks')) as {
      items: { weekStart: string; status: string }[];
    };
    expect(
      overview.items.find((item) => item.weekStart === PAST),
    ).toMatchObject({ status: 'pending' });
  });

  it('finalizes with the versions read again, never with the old ones (AC-2)', async () => {
    const user = await withWeek();
    const old = await confirmationOf(app, user, PAST);
    await setDuration(user, 45);
    await expectRefused(user, old);
    await expectRefused(user, old);

    const current = await confirmationOf(app, user, PAST);

    expect(current.reviewVersion).not.toBe(old.reviewVersion);
    await expectFinalized(user, current);
  });

  it('gives two reads of an unchanged week the same reviewVersion (AC-2)', async () => {
    const user = await withWeek();

    const first = await confirmationOf(app, user, PAST);
    const second = await confirmationOf(app, user, PAST);

    expect(second).toEqual(first);
  });

  it.each(UNSHOWN_CHANGES)(
    'finalizes with the first confirmation after %s (AC-6)',
    async (_name, before, change) => {
      const user = await withWeek();
      await before(user);
      const confirmation = await confirmationOf(app, user, PAST);
      await change(user);

      await expectFinalized(user, confirmation);
    },
  );

  it('finalizes a week with no plan, time, Event or answers (AC-6)', async () => {
    const user = await bare();
    const confirmation = await confirmationOf(app, user, PAST);
    expect(confirmation.answersVersion).toBe(0);

    await expectFinalized(user, confirmation);
  });

  it("finalizes after a change in another user's same week (AC-1)", async () => {
    const user = await withWeek();
    const other = await withWeek();
    const confirmation = await confirmationOf(app, user, PAST);
    await setDuration(other, 45);

    await expectFinalized(user, confirmation);
  });

  type Current = { reviewVersion: string; answersVersion: number };
  type Malformed = [
    string,
    ((current: Current) => object) | undefined,
    Record<string, string>,
  ];
  const review =
    (value: (current: Current) => unknown) => (current: Current) => ({
      ...current,
      reviewVersion: value(current),
    });
  const answers = (value: unknown) => (current: Current) => ({
    ...current,
    answersVersion: value,
  });
  const MALFORMED: Malformed[] = [
    [
      'no body',
      undefined,
      { reviewVersion: 'is_string', answersVersion: 'is_int' },
    ],
    [
      'no reviewVersion',
      ({ answersVersion }) => ({ answersVersion }),
      { reviewVersion: 'is_string' },
    ],
    [
      'no answersVersion',
      ({ reviewVersion }) => ({ reviewVersion }),
      { answersVersion: 'is_int' },
    ],
    [
      'a reviewVersion of 63 characters',
      review(({ reviewVersion }) => reviewVersion.slice(1)),
      { reviewVersion: 'matches' },
    ],
    [
      'a reviewVersion of 65 characters',
      review(({ reviewVersion }) => `${reviewVersion}a`),
      { reviewVersion: 'matches' },
    ],
    [
      'a reviewVersion in upper case',
      review(() => 'A'.repeat(64)),
      { reviewVersion: 'matches' },
    ],
    [
      'a number as reviewVersion',
      review(() => 7),
      { reviewVersion: 'is_string' },
    ],
    ['answersVersion -1', answers(-1), { answersVersion: 'min' }],
    ['answersVersion 1.5', answers(1.5), { answersVersion: 'is_int' }],
    ['answersVersion as text', answers('0'), { answersVersion: 'is_int' }],
    [
      'answersVersion 2147483648',
      answers(2147483648),
      { answersVersion: 'max' },
    ],
  ];

  it.each(MALFORMED)(
    'answers 400 validation_failed for %s and stores nothing (AC-7)',
    async (_name, body, codes) => {
      const user = await weekCaller(app);
      const current = await confirmationOf(app, user, PAST);

      const response = await finalize(user.token, PAST, body?.(current));

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        code: 'validation_failed',
        fieldErrors: Object.fromEntries(
          Object.entries(codes).map(([field, code]) => [
            field,
            expect.arrayContaining([code]) as unknown,
          ]),
        ),
      });
      expect(await weekTimesOf(user.workspaceId)).toEqual([]);
    },
  );

  it('answers 400 validation_failed without fieldErrors for an array as body (AC-7)', async () => {
    const user = await weekCaller(app);

    const response = await finalize(user.token, PAST, [ANY_CONFIRMATION]);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ code: 'validation_failed' });
    expect(await weekTimesOf(user.workspaceId)).toEqual([]);
  });

  it('asks a finalized week for a well-formed confirmation and does not compare it (AC-7)', async () => {
    const user = await weekCaller(app);
    await insertWeek(user.workspaceId, PAST, true, FINALIZED_AT);
    const rows = await weekTimesOf(user.workspaceId);
    const revision = await get(user, '/workspace/revision');

    const without = await finalize(user.token, PAST);
    expect(without.status).toBe(400);
    expect(await weekTimesOf(user.workspaceId)).toEqual(rows);

    const repeat = await finalize(user.token, PAST, {
      reviewVersion: randomUUID().replaceAll('-', '').repeat(2),
      answersVersion: 9,
    });

    expect(repeat.status).toBe(200);
    expect(repeat.body).toEqual({
      ...finalizedPast,
      finalizedAt: FINALIZED_AT.toISOString(),
    });
    expect(await weekTimesOf(user.workspaceId)).toEqual(rows);
    expect(await get(user, '/workspace/revision')).toEqual(revision);
    // The review of a finalized week has a version too.
    await confirmationOf(app, user, PAST);
  });

  it('validates the confirmation before the week (AC-7)', async () => {
    const user = await weekCaller(app);

    const response = await finalize(user.token, CURRENT, {
      reviewVersion: 'abc',
      answersVersion: 0,
    });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      code: 'validation_failed',
      fieldErrors: { reviewVersion: ['matches'] },
    });
  });
});
