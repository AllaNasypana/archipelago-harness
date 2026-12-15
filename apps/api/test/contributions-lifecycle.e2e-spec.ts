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
import {
  postGoalAction,
  seedGoal,
  snapshotOf,
} from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { insertWeek } from './support/week-fixtures.js';
import { weekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
const GOALS = '/api/v1/goals';
const PROJECTS = '/api/v1/projects';
// 2026-03-18 is a Wednesday. Open week: Monday 2026-03-09; finalized week: Monday 2026-03-02.
const START = new Date('2026-03-18T12:00:00.000Z');
const OPEN_DATE = '2026-03-10';
const FINALIZED_DATE = '2026-03-03';
const FINALIZED_MONDAY = '2026-03-02';

describe('Goal / Project lifecycle and Contributions stay apart (e2e, US-04-17-api)', () => {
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
  afterEach(() => cleanIdentity());

  interface SeedOptions {
    projectArchived?: boolean;
    goalArchived?: boolean;
    goalStatus?: 'active' | 'completed';
    progress?: number;
    open?: boolean;
    finalized?: boolean;
  }

  /** A signed-in user (UTC) with a Project, a Goal and the requested Contributions. */
  async function seedWorkspace(options: SeedOptions = {}) {
    const user = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const goalId = await seedGoal(
      { workspaceId: user.workspaceId, projectId },
      {
        archived: options.goalArchived,
        status: options.goalStatus,
        progress: options.progress,
      },
    );
    let openId: string | undefined;
    let finalizedId: string | undefined;
    if (options.open) {
      openId = await insertContribution({
        workspaceId: user.workspaceId,
        goalId,
        date: OPEN_DATE,
        durationMinutes: 15,
        note: 'Open',
      });
    }
    if (options.finalized) {
      finalizedId = await insertContribution({
        workspaceId: user.workspaceId,
        goalId,
        date: FINALIZED_DATE,
        durationMinutes: 25,
        note: 'Finalized',
      });
      await insertWeek(user.workspaceId, FINALIZED_MONDAY, true);
    }
    return { ...user, projectId, goalId, openId, finalizedId };
  }
  type Seeded = Awaited<ReturnType<typeof seedWorkspace>>;

  const contributionSnapshot = (user: Seeded) =>
    contributionFullRowsOf(user.workspaceId);

  /** A second Workspace with a Goal and two Contributions: every snapshot of it must stay put (AC-4). */
  async function bystander() {
    const other = await seedWorkspace({
      progress: 40,
      open: true,
      finalized: true,
    });
    return async () => ({
      goal: await snapshotOf(other.projectId, other.goalId),
      contributions: await contributionSnapshot(other),
    });
  }

  /** Runs the call, asserts it answered 2xx, and asserts both snapshots equal their state before it. */
  async function expectUnchanged(
    call: () => Promise<request.Response>,
    capture: () => Promise<unknown>,
    captureBystander: () => Promise<unknown>,
  ) {
    const before = await capture();
    const bystanderBefore = await captureBystander();
    const response = await call();
    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
    expect(await capture()).toEqual(before);
    expect(await captureBystander()).toEqual(bystanderBefore);
  }

  const auth = (token: string, call: request.Test) =>
    call.set('Authorization', `Bearer ${token}`);

  const postContribution = (user: Seeded) =>
    auth(user.token, request(app.getHttpServer()).post(CONTRIBUTIONS)).send({
      goalId: user.goalId,
      date: OPEN_DATE,
      durationMinutes: 20,
      requestId: randomUUID(),
    });
  const patchContribution = (user: Seeded, id: string, date: string) =>
    auth(
      user.token,
      request(app.getHttpServer()).patch(`${CONTRIBUTIONS}/${id}`),
    ).send({ date, durationMinutes: 45, note: 'Edited', version: 1 });
  const deleteContribution = (user: Seeded, id: string) =>
    auth(
      user.token,
      request(app.getHttpServer()).delete(`${CONTRIBUTIONS}/${id}`),
    );
  const patchGoal = (user: Seeded) =>
    auth(
      user.token,
      request(app.getHttpServer()).patch(`${GOALS}/${user.goalId}`),
    ).send({ name: 'Jog', priority: 'P3', version: 1 });
  const patchProject = (user: Seeded) =>
    auth(
      user.token,
      request(app.getHttpServer()).patch(`${PROJECTS}/${user.projectId}`),
    ).send({ name: 'Fitness', priority: 'P3', version: 1 });
  const postProjectAction = (user: Seeded, action: 'archive' | 'restore') =>
    auth(
      user.token,
      request(app.getHttpServer()).post(
        `${PROJECTS}/${user.projectId}/${action}`,
      ),
    ).send();

  describe('Contribution create, edit, delete leave the Goal alone (AC-1, AC-4)', () => {
    it('create leaves the Goal row and history equal (scenario 1)', async () => {
      const user = await seedWorkspace({ progress: 50 });
      const other = await bystander();

      await expectUnchanged(
        () => postContribution(user),
        () => snapshotOf(user.projectId, user.goalId),
        other,
      );
    });

    it('edit leaves the Goal row and history equal (scenario 2)', async () => {
      const user = await seedWorkspace({ progress: 50, open: true });
      const other = await bystander();

      await expectUnchanged(
        () => patchContribution(user, user.openId!, OPEN_DATE),
        () => snapshotOf(user.projectId, user.goalId),
        other,
      );
    });

    it('delete leaves the Goal row and history equal (scenario 3)', async () => {
      const user = await seedWorkspace({ progress: 50, open: true });
      const other = await bystander();

      await expectUnchanged(
        () => deleteContribution(user, user.openId!),
        () => snapshotOf(user.projectId, user.goalId),
        other,
      );
    });

    it('edit then delete on a Completed Goal are refused and leave it equal; after Reopen both succeed (scenario 4, D-05-16)', async () => {
      const user = await seedWorkspace({
        goalStatus: 'completed',
        progress: 100,
        open: true,
      });
      const other = await bystander();
      const goalBefore = await snapshotOf(user.projectId, user.goalId);
      const contributionsBefore = await contributionSnapshot(user);

      const edit = await patchContribution(user, user.openId!, OPEN_DATE);
      const remove = await deleteContribution(user, user.openId!);

      expect(edit.status).toBe(409);
      expect(edit.body).toEqual({ code: 'goal_completed' });
      expect(remove.status).toBe(409);
      expect(remove.body).toEqual({ code: 'goal_completed' });
      expect(await snapshotOf(user.projectId, user.goalId)).toEqual(goalBefore);
      expect(await contributionSnapshot(user)).toEqual(contributionsBefore);

      const reopen = await postGoalAction(
        app,
        user.token,
        user.goalId,
        'reopen',
      );
      expect(reopen.status).toBe(200);
      const bystanderBefore = await other();
      const editAfter = await patchContribution(user, user.openId!, OPEN_DATE);
      expect(editAfter.status).toBe(200);
      const removeAfter = await deleteContribution(user, user.openId!);
      expect(removeAfter.status).toBe(204);
      expect(await other()).toEqual(bystanderBefore);
    });
  });

  describe('Goal lifecycle and edit leave its Contributions alone (AC-2, AC-4)', () => {
    const both = { open: true, finalized: true };

    it('archive (scenario 5)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'archive'),
        () => contributionSnapshot(user),
        other,
      );
    });

    it('restore (scenario 6)', async () => {
      const user = await seedWorkspace({ ...both, goalArchived: true });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'restore'),
        () => contributionSnapshot(user),
        other,
      );
    });

    it('complete (scenario 7)', async () => {
      const user = await seedWorkspace({ ...both, progress: 100 });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'complete'),
        () => contributionSnapshot(user),
        other,
      );
    });

    it('reopen (scenario 8)', async () => {
      const user = await seedWorkspace({
        ...both,
        goalStatus: 'completed',
        progress: 100,
      });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'reopen'),
        () => contributionSnapshot(user),
        other,
      );
    });

    it('edit (scenario 9)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => patchGoal(user),
        () => contributionSnapshot(user),
        other,
      );
    });
  });

  describe('Project lifecycle and edit leave the Contributions of its Goals alone (AC-3, AC-4)', () => {
    const both = { open: true, finalized: true };

    it('archive (scenario 10)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => postProjectAction(user, 'archive'),
        () => contributionSnapshot(user),
        other,
      );
    });

    it('restore, then a finalized Contribution still answers 409 week_finalized to edit and delete (scenario 11, CON-AC-28)', async () => {
      const user = await seedWorkspace({ ...both, projectArchived: true });
      const other = await bystander();

      await expectUnchanged(
        () => postProjectAction(user, 'restore'),
        () => contributionSnapshot(user),
        other,
      );
      const before = await contributionSnapshot(user);

      const edit = await patchContribution(
        user,
        user.finalizedId!,
        FINALIZED_DATE,
      );
      const remove = await deleteContribution(user, user.finalizedId!);

      expect(edit.status).toBe(409);
      expect(edit.body).toEqual({ code: 'week_finalized' });
      expect(remove.status).toBe(409);
      expect(remove.body).toEqual({ code: 'week_finalized' });
      expect(await contributionSnapshot(user)).toEqual(before);
    });

    it('edit (scenario 12)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => patchProject(user),
        () => contributionSnapshot(user),
        other,
      );
    });
  });
});
