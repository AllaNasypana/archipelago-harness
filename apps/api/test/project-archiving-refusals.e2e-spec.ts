import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import {
  contributionFullRowsOf,
  insertContribution,
} from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { goalRowsOf, goalTransitionsOf } from './support/goal-fixtures.js';
import { postGoalAction, seedGoal } from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';
import { weekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
const GOALS = '/api/v1/goals';
const PROJECTS = '/api/v1/projects';
// The Workspace is UTC; Goals are created Monday 2026-03-02, the week of 2026-03-09 is open.
const CREATED = new Date('2026-03-02T09:00:00.000Z');
const ARCHIVE_AT = new Date('2026-03-10T10:00:00.000Z');
const RESTORE_AT = new Date('2026-03-13T10:00:00.000Z');
const MADE_ON = '2026-03-09';

type Kind = 'active' | 'completed';

describe('A Goal archived with its Project refuses changes; BR-014 after Restore Project (e2e, US-06-22-api AC-6)', () => {
  let app: INestApplication;
  let clock: FakeClock;

  beforeAll(async () => {
    clock = new FakeClock(ARCHIVE_AT);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(ARCHIVE_AT));
  afterEach(cleanIdentity);

  const as = (token: string, call: request.Test) =>
    call.set('Authorization', `Bearer ${token}`);
  const projectAction = (user: Seeded, action: 'archive' | 'restore') =>
    as(
      user.token,
      request(app.getHttpServer()).post(
        `${PROJECTS}/${user.projectId}/${action}`,
      ),
    );

  /** Signs in again at the current clock: a token minted days earlier has expired. */
  async function signIn(user: Seeded): Promise<string> {
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    return response.body.accessToken as string;
  }

  /** An Active Project with an Active Goal at 100 (one Contribution) and a Completed Goal. */
  async function seeded() {
    const user = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const owner = { workspaceId: user.workspaceId, projectId };
    const active = await seedGoal(owner, {
      name: 'Run',
      nameKey: 'run',
      progress: 100,
      createdAt: CREATED,
    });
    const completed = await seedGoal(owner, {
      name: 'Swim',
      nameKey: 'swim',
      progress: 100,
      status: 'completed',
      createdAt: CREATED,
    });
    const contribution = await insertContribution({
      workspaceId: user.workspaceId,
      goalId: active,
      date: MADE_ON,
    });
    return { ...user, projectId, active, completed, contribution };
  }

  type Seeded = Awaited<ReturnType<typeof seeded>>;

  /** Seeds, archives the Project and checks the Given: both Goals archived with it. */
  async function archivedWithProject() {
    const user = await seeded();
    expect((await projectAction(user, 'archive')).status).toBe(200);
    const rows = await goalRowsOf(user.projectId);
    expect(rows).toHaveLength(2);
    for (const row of rows) {
      expect(
        row.archived_at,
        `${row.name} is archived with the Project`,
      ).toEqual(ARCHIVE_AT);
      expect(row.archived_with_project).toBe(true);
    }
    return user;
  }

  const stateOf = async (user: Seeded) => ({
    goals: await goalRowsOf(user.projectId),
    transitions: [
      await goalTransitionsOf(user.active),
      await goalTransitionsOf(user.completed),
    ],
    contributions: await contributionFullRowsOf(user.workspaceId),
  });

  const goalOf = (user: Seeded, kind: Kind) =>
    kind === 'active' ? user.active : user.completed;
  const versionOf = async (user: Seeded, kind: Kind) =>
    (await goalRowsOf(user.projectId)).find(
      (row) => row.id === goalOf(user, kind),
    )!.version;

  type Change = (
    user: Seeded,
    kind: Kind,
  ) => Promise<request.Response> | request.Test;
  const goalCall =
    (
      method: 'post' | 'patch',
      path: (user: Seeded, kind: Kind) => string,
      body: (user: Seeded, kind: Kind) => Promise<object | undefined>,
    ): Change =>
    async (user, kind) =>
      as(
        user.token,
        request(app.getHttpServer())[method](path(user, kind)),
      ).send(await body(user, kind));

  const refusals: [string, Kind, Change][] = [
    [
      'Restore Goal',
      'active',
      (u, k) => postGoalAction(app, u.token, goalOf(u, k), 'restore'),
    ],
    [
      'Restore Goal',
      'completed',
      (u, k) => postGoalAction(app, u.token, goalOf(u, k), 'restore'),
    ],
    [
      'Edit',
      'active',
      goalCall(
        'patch',
        (u, k) => `${GOALS}/${goalOf(u, k)}`,
        async (u, k) => ({
          name: 'Jog',
          priority: 'P2',
          version: await versionOf(u, k),
        }),
      ),
    ],
    [
      'Edit',
      'completed',
      goalCall(
        'patch',
        (u, k) => `${GOALS}/${goalOf(u, k)}`,
        async (u, k) => ({
          name: 'Jog',
          priority: 'P2',
          version: await versionOf(u, k),
        }),
      ),
    ],
    [
      'Progress',
      'active',
      goalCall(
        'patch',
        (u, k) => `${GOALS}/${goalOf(u, k)}/progress`,
        async (u, k) => ({
          progress: 60,
          version: await versionOf(u, k),
        }),
      ),
    ],
    [
      'Progress',
      'completed',
      goalCall(
        'patch',
        (u, k) => `${GOALS}/${goalOf(u, k)}/progress`,
        async (u, k) => ({
          progress: 60,
          version: await versionOf(u, k),
        }),
      ),
    ],
    [
      'Complete',
      'active',
      (u) => postGoalAction(app, u.token, u.active, 'complete'),
    ],
    [
      'Reopen',
      'completed',
      (u) => postGoalAction(app, u.token, u.completed, 'reopen'),
    ],
    [
      'Contribution add',
      'active',
      (u) =>
        as(u.token, request(app.getHttpServer()).post(CONTRIBUTIONS)).send({
          goalId: u.active,
          date: '2026-03-10',
          durationMinutes: 20,
          requestId: randomUUID(),
        }),
    ],
    [
      'Contribution edit',
      'active',
      (u) =>
        as(
          u.token,
          request(app.getHttpServer()).patch(
            `${CONTRIBUTIONS}/${u.contribution}`,
          ),
        ).send({ date: MADE_ON, durationMinutes: 45, version: 1 }),
    ],
    [
      'Contribution delete',
      'active',
      (u) =>
        as(
          u.token,
          request(app.getHttpServer()).delete(
            `${CONTRIBUTIONS}/${u.contribution}`,
          ),
        ),
    ],
  ];

  it.each(refusals)(
    '%s of the %s Goal answers 409 project_archived and changes no Goal, history or Contribution row (AC-6, D-06-28)',
    async (_name, kind, change) => {
      const user = await archivedWithProject();
      const before = await stateOf(user);

      const response = await change(user, kind);

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ code: 'project_archived' });
      expect(await stateOf(user)).toEqual(before);
    },
  );

  const repeats: [string, Kind, (user: Seeded) => request.Test][] = [
    [
      'Archive Goal',
      'active',
      (u) => postGoalAction(app, u.token, u.active, 'archive'),
    ],
    [
      'Archive Goal',
      'completed',
      (u) => postGoalAction(app, u.token, u.completed, 'archive'),
    ],
    [
      'Complete',
      'completed',
      (u) => postGoalAction(app, u.token, u.completed, 'complete'),
    ],
    [
      'Reopen',
      'active',
      (u) => postGoalAction(app, u.token, u.active, 'reopen'),
    ],
  ];

  it.each(repeats)(
    '%s of the %s Goal, whose target it already holds, answers 200 with the Goal and changes nothing (AC-6, R13)',
    async (_name, kind, repeat) => {
      const user = await archivedWithProject();
      const before = await stateOf(user);

      const response = await repeat(user);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: goalOf(user, kind),
        archived: true,
      });
      expect(await stateOf(user)).toEqual(before);
    },
  );

  it('after Restore Project a Contribution dated inside the archived period answers 422 goal_not_active_on_date and one on the restore day 201 (AC-6, BR-014 D23)', async () => {
    const user = await archivedWithProject();
    clock.set(RESTORE_AT);
    const token = await signIn(user);
    expect(
      (
        await as(
          token,
          request(app.getHttpServer()).post(
            `${PROJECTS}/${user.projectId}/restore`,
          ),
        )
      ).status,
    ).toBe(200);
    const add = (date: string) =>
      as(token, request(app.getHttpServer()).post(CONTRIBUTIONS)).send({
        goalId: user.active,
        date,
        durationMinutes: 20,
        requestId: randomUUID(),
      });
    const before = await contributionFullRowsOf(user.workspaceId);

    const inside = await add('2026-03-11');

    expect(inside.status).toBe(422);
    expect(inside.body).toEqual({ code: 'goal_not_active_on_date' });
    expect(await contributionFullRowsOf(user.workspaceId)).toEqual(before);

    const onRestoreDay = await add('2026-03-13');

    expect(onRestoreDay.status).toBe(201);
  });
});
