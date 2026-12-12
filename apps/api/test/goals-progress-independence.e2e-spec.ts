import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import {
  contributionFullRowsOf,
  insertContribution,
} from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import {
  insertProgressEvent,
  progressEventFullRowsOf,
} from './support/goal-fixtures.js';
import {
  postGoalAction,
  seedGoal,
  snapshotOf,
} from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { finalizeWeek, insertWeek } from './support/week-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

const CONTRIBUTIONS = '/api/v1/contributions';
const GOALS = '/api/v1/goals';
const PROJECTS = '/api/v1/projects';
// 2026-03-18 is a Wednesday. Open week: Monday 2026-03-09; finalized week: Monday 2026-03-02.
const START = new Date('2026-03-18T12:00:00.000Z');
const OPEN_DATE = '2026-03-10';
const FINALIZED_DATE = '2026-03-03';
const FINALIZED_MONDAY = '2026-03-02';
const OPEN_MONDAY = '2026-03-09';
const OPEN_EVENT_AT = new Date('2026-03-10T10:00:00.000Z');
const FINALIZED_EVENT_AT = new Date('2026-03-03T10:00:00.000Z');

describe('Progress Events stay apart from Contributions and lifecycle (e2e, US-05-05-api)', () => {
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

  /** A signed-in user (UTC) with a Project, a Goal, two Events and the requested Contributions. */
  async function seedWorkspace(options: SeedOptions = {}) {
    const user = await weekCaller(app);
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
      archived: options.projectArchived,
    });
    const progress = options.progress ?? 0;
    const goalId = await seedGoal(
      { workspaceId: user.workspaceId, projectId },
      {
        archived: options.goalArchived,
        status: options.goalStatus,
        progress,
      },
    );
    const half = Math.floor(progress / 2);
    const finalizedEventId = await insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId,
      previousProgress: 0,
      newProgress: half,
      note: 'Early',
      occurredAt: FINALIZED_EVENT_AT,
    });
    const openEventId = await insertProgressEvent({
      workspaceId: user.workspaceId,
      goalId,
      previousProgress: half,
      newProgress: progress,
      note: 'Later',
      occurredAt: OPEN_EVENT_AT,
    });
    let openContributionId: string | undefined;
    if (options.open) {
      openContributionId = await insertContribution({
        workspaceId: user.workspaceId,
        goalId,
        date: OPEN_DATE,
        durationMinutes: 15,
        note: 'Open',
      });
    }
    let contributionId: string | undefined;
    if (options.finalized) {
      contributionId = await insertContribution({
        workspaceId: user.workspaceId,
        goalId,
        date: FINALIZED_DATE,
        durationMinutes: 25,
        note: 'Finalized',
      });
    }
    await insertWeek(user.workspaceId, FINALIZED_MONDAY, true);
    return {
      ...user,
      projectId,
      goalId,
      openEventId,
      finalizedEventId,
      openId: openContributionId,
      finalizedId: contributionId,
    };
  }
  type Seeded = Awaited<ReturnType<typeof seedWorkspace>>;

  /** A second Workspace: every capture of it must stay put. */
  async function bystander() {
    const other = await seedWorkspace({
      progress: 40,
      open: true,
      finalized: true,
    });
    return async () => ({
      goal: await snapshotOf(other.projectId, other.goalId),
      events: await progressEventFullRowsOf(other.workspaceId),
      contributions: await contributionFullRowsOf(other.workspaceId),
    });
  }

  /** Runs the call, asserts a 2xx answer, and asserts both captures equal their state before it. */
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
  const patchContribution = (user: Seeded, id: string) =>
    auth(
      user.token,
      request(app.getHttpServer()).patch(`${CONTRIBUTIONS}/${id}`),
    ).send({
      date: OPEN_DATE,
      durationMinutes: 45,
      note: 'Edited',
      version: 1,
    });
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
  const patchProgress = (user: Seeded, progress: number) =>
    auth(
      user.token,
      request(app.getHttpServer()).patch(`${GOALS}/${user.goalId}/progress`),
    ).send({ progress, version: 1 });

  const goalAndEvents = (user: Seeded) => async () => ({
    goal: await snapshotOf(user.projectId, user.goalId),
    events: await progressEventFullRowsOf(user.workspaceId),
  });
  const eventRows = (user: Seeded) => () =>
    progressEventFullRowsOf(user.workspaceId);

  describe('Contribution operations leave the Goal and its Events alone (AC-1)', () => {
    const both = { progress: 50, open: true, finalized: true };

    it('create (AC-1)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => postContribution(user),
        goalAndEvents(user),
        other,
      );
    });

    it('edit in the open week (AC-1)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => patchContribution(user, user.openId!),
        goalAndEvents(user),
        other,
      );
    });

    it('delete in the open week (AC-1)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();

      await expectUnchanged(
        () => deleteContribution(user, user.openId!),
        goalAndEvents(user),
        other,
      );
    });

    it('edit then delete on a Completed Goal at 100% (AC-1)', async () => {
      const user = await seedWorkspace({
        goalStatus: 'completed',
        progress: 100,
        open: true,
        finalized: true,
      });
      const other = await bystander();

      await expectUnchanged(
        () => patchContribution(user, user.openId!),
        goalAndEvents(user),
        other,
      );
      await expectUnchanged(
        () => deleteContribution(user, user.openId!),
        goalAndEvents(user),
        other,
      );
    });

    it('Update Progress leaves every Contribution and appends exactly one Event (AC-1, BR-017)', async () => {
      const user = await seedWorkspace(both);
      const other = await bystander();
      const eventsBefore = await progressEventFullRowsOf(user.workspaceId);

      await expectUnchanged(
        () => patchProgress(user, 60),
        () => contributionFullRowsOf(user.workspaceId),
        other,
      );

      const eventsAfter = await progressEventFullRowsOf(user.workspaceId);
      expect(eventsAfter).toHaveLength(eventsBefore.length + 1);
      expect(eventsAfter.slice(0, eventsBefore.length)).toEqual(eventsBefore);
      expect(eventsAfter.at(-1)).toMatchObject({
        previous_progress: 50,
        new_progress: 60,
      });
    });
  });

  describe('Complete and reopen leave progress and Events alone (AC-2)', () => {
    it('complete, then reopen, an Active Goal at 100% (AC-2)', async () => {
      const user = await seedWorkspace({ progress: 100 });
      const other = await bystander();
      const eventsBefore = await progressEventFullRowsOf(user.workspaceId);

      for (const action of ['complete', 'reopen'] as const) {
        const bystanderBefore = await other();
        const response = await postGoalAction(
          app,
          user.token,
          user.goalId,
          action,
        );
        expect(response.status).toBeGreaterThanOrEqual(200);
        expect(response.status).toBeLessThan(300);
        const snapshot = await snapshotOf(user.projectId, user.goalId);
        expect(snapshot.row?.progress).toBe(100);
        expect(await progressEventFullRowsOf(user.workspaceId)).toEqual(
          eventsBefore,
        );
        expect(await other()).toEqual(bystanderBefore);
      }
    });
  });

  describe('Goal and Project lifecycle and edit leave the Events alone (AC-3)', () => {
    const both = { open: true, finalized: true };

    it('Goal archive (AC-3)', async () => {
      const user = await seedWorkspace({ ...both, progress: 50 });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'archive'),
        eventRows(user),
        other,
      );
    });

    it('Goal restore (AC-3)', async () => {
      const user = await seedWorkspace({
        ...both,
        progress: 50,
        goalArchived: true,
      });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'restore'),
        eventRows(user),
        other,
      );
    });

    it('Goal complete at 100% (AC-3)', async () => {
      const user = await seedWorkspace({ ...both, progress: 100 });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'complete'),
        eventRows(user),
        other,
      );
    });

    it('Goal reopen (AC-3)', async () => {
      const user = await seedWorkspace({
        ...both,
        goalStatus: 'completed',
        progress: 100,
      });
      const other = await bystander();

      await expectUnchanged(
        () => postGoalAction(app, user.token, user.goalId, 'reopen'),
        eventRows(user),
        other,
      );
    });

    it('Goal edit (AC-3)', async () => {
      const user = await seedWorkspace({ ...both, progress: 50 });
      const other = await bystander();

      await expectUnchanged(() => patchGoal(user), eventRows(user), other);
    });

    it('Project archive (AC-3)', async () => {
      const user = await seedWorkspace({ ...both, progress: 50 });
      const other = await bystander();

      await expectUnchanged(
        () => postProjectAction(user, 'archive'),
        eventRows(user),
        other,
      );
    });

    it('Project restore (AC-3)', async () => {
      const user = await seedWorkspace({
        ...both,
        progress: 50,
        projectArchived: true,
      });
      const other = await bystander();

      await expectUnchanged(
        () => postProjectAction(user, 'restore'),
        eventRows(user),
        other,
      );
    });

    it('Project edit (AC-3)', async () => {
      const user = await seedWorkspace({ ...both, progress: 50 });
      const other = await bystander();

      await expectUnchanged(() => patchProject(user), eventRows(user), other);
    });
  });

  describe('A finalized week keeps its Events and no route edits them (AC-4)', () => {
    const probe = (user: Seeded, method: 'patch' | 'delete', id: string) =>
      auth(
        user.token,
        request(app.getHttpServer())[method](
          `${GOALS}/${user.goalId}/progress-events/${id}`,
        ),
      ).send();

    it('finalizing the week leaves the Events and lists them as finalized (AC-4)', async () => {
      const user = await seedWorkspace({ progress: 50 });
      await insertWeek(user.workspaceId, OPEN_MONDAY, false);
      const other = await bystander();
      const before = await progressEventFullRowsOf(user.workspaceId);
      const bystanderBefore = await other();

      await finalizeWeek(user.workspaceId, OPEN_MONDAY);

      expect(await progressEventFullRowsOf(user.workspaceId)).toEqual(before);
      expect(await other()).toEqual(bystanderBefore);
      const listed = await getWith(
        app,
        `${GOALS}/${user.goalId}/progress-events`,
        user.token,
      );
      expect(listed.status).toBe(200);
      expect(listed.body.items).toHaveLength(before.length);
      for (const item of listed.body.items) {
        expect(item.finalized).toBe(true);
      }
    });

    it.each(['patch', 'delete'] as const)(
      '%s of an Event answers 404 route_not_found and changes nothing (AC-4)',
      async (method) => {
        const user = await seedWorkspace({ progress: 50 });
        const other = await bystander();
        const before = await progressEventFullRowsOf(user.workspaceId);
        const bystanderBefore = await other();

        const response = await probe(user, method, user.openEventId);

        expect(response.status).toBe(404);
        expect(response.body.code).toBe('route_not_found');
        expect(await progressEventFullRowsOf(user.workspaceId)).toEqual(before);
        expect(await other()).toEqual(bystanderBefore);
      },
    );

    it('the OpenAPI document offers only get on progress-events paths (AC-4)', () => {
      const paths = Object.entries(
        buildOpenApiDocument(app).paths ?? {},
      ).filter(([path]) => path.includes('progress-events'));

      expect(paths.length).toBeGreaterThan(0);
      for (const [, item] of paths) {
        expect(Object.keys(item)).toEqual(['get']);
      }
    });
  });
});
