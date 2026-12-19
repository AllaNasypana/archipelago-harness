import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  contributionFullRowsOf,
  insertContribution,
} from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  archivedWithProjectColumnExists,
  goalRowsOf,
  goalTransitionsOf,
  insertGoal,
  insertGoalTransition,
  insertProgressEvent,
  progressEventFullRowsOf,
} from './support/goal-fixtures.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { captureLogs, type LogCapture } from './support/log-capture.js';
import { insertProject, projectRowOf } from './support/project-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';
import { planFullRowsOf } from './support/weekly-plan-fixtures.js';

const PROJECTS = '/api/v1/projects';
const IMPACT = '/api/v1/focus/impact';
// A Wednesday in an open week; the Workspace is UTC.
const START = new Date('2026-03-18T12:00:00.000Z');
const CREATED = new Date('2026-03-02T09:00:00.000Z');
const OWN_ARCHIVE = new Date('2026-03-05T08:00:00.000Z');
const W = '2026-03-16';
const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

describe('Archive Project and Restore Project cascade to Goals (e2e, US-06-22-api)', () => {
  let app: INestApplication;
  let logs: LogCapture | undefined;

  beforeAll(async () => {
    app = await createE2eApp({
      clock: new FakeClock(START),
      hasher: new FakePasswordHasher(),
    });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(async () => {
    logs?.restore();
    logs = undefined;
    await cleanIdentity();
  });

  const post = (token: string | undefined, id: string, action: string) => {
    const call = request(app.getHttpServer()).post(
      `${PROJECTS}/${id}/${action}`,
    );
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  /** An Active Project: Active, Completed, own-archived Goals; a Contribution; a progress Event. */
  async function seeded() {
    const user = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const goal = (
      name: string,
      options: Partial<Parameters<typeof insertGoal>[0]>,
    ) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
        createdAt: CREATED,
        ...options,
      });
    const run = await goal('Run', { progress: 40 });
    const jog = await goal('Jog', { progress: 20 });
    const swim = await goal('Swim', { status: 'completed', progress: 100 });
    const alone = await goal('Alone', {
      archived: true,
      archivedAt: OWN_ARCHIVE,
    });
    await insertGoalTransition({
      goalId: alone,
      workspaceId: user.workspaceId,
      kind: 'archived',
      occurredAt: OWN_ARCHIVE,
    });
    await insertContribution({
      workspaceId: user.workspaceId,
      goalId: run,
      date: '2026-03-17',
    });
    await insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId: run,
      previousProgress: 20,
      newProgress: 40,
      occurredAt: new Date('2026-03-12T10:00:00.000Z'),
    });
    return { ...user, projectId, run, jog, swim, alone };
  }
  type Seeded = Awaited<ReturnType<typeof seeded>>;

  const rowOf = async (user: Seeded, id: string) =>
    (await goalRowsOf(user.projectId)).find((row) => row.id === id)!;
  const stateOf = async (user: Seeded) => ({
    project: await projectRowOf(user.projectId),
    goals: await goalRowsOf(user.projectId),
    transitions: await Promise.all(
      [user.run, user.jog, user.swim, user.alone].map((id) =>
        goalTransitionsOf(id),
      ),
    ),
  });

  it('archives the Active and Completed Goals with the Project at its instant, the mark set, version + 1, status and progress kept, one archived row each; the own-archived Goal is unchanged (AC-1)', async () => {
    const user = await seeded();
    const aloneBefore = await rowOf(user, user.alone);

    const response = await post(user.token, user.projectId, 'archive');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: user.projectId,
      status: 'archived',
    });
    const archivedAt = (await projectRowOf(user.projectId))!.archived_at;
    expect(archivedAt).toEqual(START);
    for (const [id, status, progress] of [
      [user.run, 'active', 40],
      [user.jog, 'active', 20],
      [user.swim, 'completed', 100],
    ] as const) {
      expect(await rowOf(user, id)).toMatchObject({
        archived_at: archivedAt,
        archived_with_project: true,
        version: 2,
        status,
        progress,
      });
      expect(await goalTransitionsOf(id)).toEqual([
        {
          kind: 'archived',
          occurred_at: archivedAt,
          workspace_id: user.workspaceId,
        },
      ]);
    }
    expect(await rowOf(user, user.alone)).toEqual(aloneBefore);
    expect(await goalTransitionsOf(user.alone)).toHaveLength(1);
  });

  it('archives exactly the Goals the impact read counted before (AC-1, US-06-21-api)', async () => {
    const user = await seeded();
    const impact = await getWith(
      app,
      `${IMPACT}/project-archive/${user.projectId}`,
      user.token,
    );
    expect(impact.status).toBe(200);
    const before = await goalRowsOf(user.projectId);

    await post(user.token, user.projectId, 'archive');

    const changed = (await goalRowsOf(user.projectId)).filter(
      (row, index) => row.version !== before[index]!.version,
    );
    expect(changed).toHaveLength(impact.body.goalCount);
  });

  it('restores exactly the marked Goals with the Project: mark cleared, version + 1, status and progress kept, one restored row each; the own-archived Goal stays archived (AC-2)', async () => {
    const user = await seeded();
    await post(user.token, user.projectId, 'archive');
    const aloneBefore = await rowOf(user, user.alone);

    const response = await post(user.token, user.projectId, 'restore');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      id: user.projectId,
      status: 'active',
    });
    for (const [id, status, progress] of [
      [user.run, 'active', 40],
      [user.jog, 'active', 20],
      [user.swim, 'completed', 100],
    ] as const) {
      expect(await rowOf(user, id)).toMatchObject({
        archived_at: null,
        archived_with_project: false,
        version: 3,
        status,
        progress,
      });
      expect((await goalTransitionsOf(id)).map((row) => row.kind)).toEqual([
        'archived',
        'restored',
      ]);
    }
    expect(await rowOf(user, user.alone)).toEqual(aloneBefore);
    expect(await goalTransitionsOf(user.alone)).toHaveLength(1);
  });

  it('restores a Goal in the shape the migration backfills: Project archived_at, mark, one archived row (AC-2, AC-4)', async () => {
    expect(
      await archivedWithProjectColumnExists(),
      'the migration adds goals.archived_with_project',
    ).toBe(true);
    const user = await weekCaller(app);
    const archivedAt = new Date('2026-03-06T07:00:00.000Z');
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: true,
    });
    const goalId = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      createdAt: CREATED,
      archivedAt,
      archivedWithProject: true,
    });
    await insertGoalTransition({
      goalId,
      workspaceId: user.workspaceId,
      kind: 'archived',
      occurredAt: archivedAt,
    });

    expect((await post(user.token, projectId, 'restore')).status).toBe(200);

    expect((await goalRowsOf(projectId))[0]).toMatchObject({
      archived_at: null,
      archived_with_project: false,
    });
    expect((await goalTransitionsOf(goalId)).map((row) => row.kind)).toEqual([
      'archived',
      'restored',
    ]);
  });

  it.each(['archive', 'restore'] as const)(
    'a repeated %s answers 200 with the current Project and changes no Project, Goal or history row (AC-3)',
    async (action) => {
      const user = await seeded();
      if (action === 'restore') {
        const untouched = await stateOf(user);
        expect((await post(user.token, user.projectId, 'restore')).status).toBe(
          200,
        );
        expect(await stateOf(user)).toEqual(untouched);
        await post(user.token, user.projectId, 'archive');
        expect(
          (await rowOf(user, user.run)).archived_at,
          'the Archive cascaded to the Goal',
        ).not.toBeNull();
        await post(user.token, user.projectId, 'restore');
      } else {
        await post(user.token, user.projectId, 'archive');
      }
      const before = await stateOf(user);
      expect(
        (await rowOf(user, user.run)).archived_at !== null,
        'the first call has run its cascade',
      ).toBe(action === 'archive');

      const response = await post(user.token, user.projectId, action);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: user.projectId,
        status: action === 'archive' ? 'archived' : 'active',
      });
      expect(await stateOf(user)).toEqual(before);
    },
  );

  const goalCall = (
    method: 'get' | 'post',
    token: string,
    id: string,
    action = '',
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1/goals/${id}${action}`)
      .set('Authorization', `Bearer ${token}`);
  const flagsOf = (response: { body: Record<string, unknown> }) => [
    response.body['archived'],
    response.body['archivedWithProject'],
  ];

  it('reads true/true for a Goal archived with the Project, true/false for one archived on its own before it, false/false once restored (US-06-23-api AC-1, AC-2, AC-3)', async () => {
    const user = await seeded();
    const own = await goalCall('post', user.token, user.jog, '/archive');
    expect(flagsOf(own)).toEqual([true, false]);

    await post(user.token, user.projectId, 'archive');

    for (const [id, expected] of [
      [user.run, [true, true]],
      [user.swim, [true, true]],
      [user.jog, [true, false]],
      [user.alone, [true, false]],
    ] as const) {
      const read = await goalCall('get', user.token, id);
      expect(flagsOf(read), id).toEqual(expected);
    }

    await post(user.token, user.projectId, 'restore');

    for (const [id, expected] of [
      [user.run, [false, false]],
      [user.swim, [false, false]],
      [user.jog, [true, false]],
      [user.alone, [true, false]],
    ] as const) {
      const read = await goalCall('get', user.token, id);
      expect(flagsOf(read), id).toEqual(expected);
    }
    const restored = await goalCall('post', user.token, user.alone, '/restore');
    expect(restored.status).toBe(200);
    expect(flagsOf(restored)).toEqual([false, false]);
  });

  it('answers a repeat Archive, Complete or Reopen of a Goal archived with the Project with 200, true/true and an unchanged row (US-06-23-api AC-1, AC-4)', async () => {
    const user = await seeded();
    await post(user.token, user.projectId, 'archive');
    const before = await stateOf(user);

    const calls = [
      await goalCall('post', user.token, user.run, '/archive'),
      await goalCall('post', user.token, user.swim, '/archive'),
      await goalCall('post', user.token, user.swim, '/complete'),
      await goalCall('post', user.token, user.run, '/reopen'),
    ];

    for (const call of calls) {
      expect(call.status).toBe(200);
      expect(flagsOf(call)).toEqual([true, true]);
    }
    expect(await stateOf(user)).toEqual(before);
  });

  it('answers an Edit of a Goal restored with its Project with false/false (US-06-23-api AC-4)', async () => {
    const user = await seeded();
    await post(user.token, user.projectId, 'archive');
    await post(user.token, user.projectId, 'restore');
    const version = (await rowOf(user, user.run)).version;

    const edit = await request(app.getHttpServer())
      .patch(`/api/v1/goals/${user.run}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({ name: 'Run', priority: 'P2', version });

    expect(edit.status).toBe(200);
    expect(flagsOf(edit)).toEqual([false, false]);
  });

  it("answers 403 forbidden for another Workspace's Project with one warn line and leaves its Goals unchanged (AC-3)", async () => {
    const caller = await weekCaller(app);
    const owner = await seeded();
    const before = await stateOf(owner);
    logs = captureLogs();
    logs.clear();

    const response = await post(caller.token, owner.projectId, 'archive');

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ code: 'forbidden' });
    expect(logs.entries()).toHaveLength(1);
    expect(logs.entries()[0]).toMatchObject({
      level: 'warn',
      userId: caller.id,
    });
    expect(await stateOf(owner)).toEqual(before);
  });

  it('answers 404 project_not_found, 400 validation_failed and 401 session_invalid (AC-3)', async () => {
    const caller = await weekCaller(app);

    const unknown = await post(caller.token, V4, 'restore');
    const malformed = await post(caller.token, 'not-a-uuid', 'archive');
    const anonymous = await post(undefined, V4, 'archive');
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ code: 'project_not_found' });
    expect(malformed.status).toBe(400);
    expect(malformed.body.fieldErrors.id).toEqual(['is_uuid']);
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.code).toBe('session_invalid');
  });

  it('changes no Contribution, Progress Event or stored plan across Archive and Restore (AC-5)', async () => {
    const user = await seeded();
    const plan = await request(app.getHttpServer())
      .post(`/api/v1/focus/plans/${W}`)
      .set('Authorization', `Bearer ${user.token}`)
      .send({
        version: 0,
        goals: [
          { goalId: user.run, plannedAttention: 60 },
          { goalId: user.jog, plannedAttention: 40 },
        ],
      });
    expect(plan.status).toBeLessThan(300);
    const rows = async () => ({
      contributions: await contributionFullRowsOf(user.workspaceId),
      events: await progressEventFullRowsOf(user.workspaceId),
      plans: await planFullRowsOf(user.workspaceId),
    });
    const before = await rows();
    expect(before.plans).toMatchObject({ plans: [expect.anything()] });

    await post(user.token, user.projectId, 'archive');
    expect(
      (await rowOf(user, user.run)).archived_at,
      'the cascade ran',
    ).not.toBeNull();
    expect(await rows()).toEqual(before);

    await post(user.token, user.projectId, 'restore');
    expect(await rows()).toEqual(before);
  });
});
