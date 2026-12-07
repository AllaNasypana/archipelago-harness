import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  insertSession,
} from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';

const COUNTS = '/api/v1/goals/counts';
const START = new Date('2026-01-01T00:00:00.000Z');

describe('GET /api/v1/goals/counts (e2e, US-03-09-api)', () => {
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

  /** A user with a Workspace and a real access token from sign-in. */
  async function caller() {
    const user = await createUserWithWorkspace();
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: user.email, password: 'pw' });
    expect(response.status).toBe(200);
    return { ...user, token: response.body.accessToken as string };
  }

  const project = (workspaceId: string, name: string, archived = false) =>
    insertProject({
      workspaceId,
      name,
      nameKey: name.toLowerCase(),
      priority: 1,
      archived,
    });

  const goal = (
    workspaceId: string,
    projectId: string,
    name: string,
    options: Partial<Parameters<typeof insertGoal>[0]> = {},
  ) =>
    insertGoal({
      workspaceId,
      projectId,
      name,
      nameKey: name.toLowerCase(),
      priority: 2,
      ...options,
    });

  const counts = (token: string | undefined, path = COUNTS) => {
    const call = request(app.getHttpServer()).get(path);
    return token ? call.set('Authorization', `Bearer ${token}`) : call;
  };

  describe('counts (AC-1, AC-2)', () => {
    it('answers 200 with one entry per Project, counting every status and archive flag (AC-1)', async () => {
      const user = await caller();
      const health = await project(user.workspaceId, 'Health');
      const old = await project(user.workspaceId, 'Old', true);
      await goal(user.workspaceId, health, 'Run');
      await goal(user.workspaceId, health, 'Swim', {
        status: 'completed',
        progress: 100,
      });
      await goal(user.workspaceId, health, 'Walk', { archived: true });
      await goal(user.workspaceId, health, 'Row', {
        archived: true,
        status: 'completed',
        progress: 100,
      });
      await goal(user.workspaceId, old, 'Sit');

      const response = await counts(user.token);

      expect(response.status).toBe(200);
      expect(Object.keys(response.body)).toEqual(['items']);
      expect(response.body.items).toHaveLength(2);
      expect(response.body.items).toEqual(
        expect.arrayContaining([
          { projectId: health, goalCount: 4 },
          { projectId: old, goalCount: 1 },
        ]),
      );
      expect(
        response.body.items.map((i: { projectId: string }) => i.projectId),
      ).toEqual([health, old].sort());
    });

    it('leaves out a Project without Goals (AC-2)', async () => {
      const user = await caller();
      const withGoal = await project(user.workspaceId, 'Health');
      await project(user.workspaceId, 'Empty');
      await goal(user.workspaceId, withGoal, 'Run');

      const response = await counts(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [{ projectId: withGoal, goalCount: 1 }],
      });
    });
  });

  describe('Workspace scope (AC-3)', () => {
    it('answers 200 with items [] for a user without Goals, never 403', async () => {
      const user = await caller();
      await project(user.workspaceId, 'Empty');

      const response = await counts(user.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ items: [] });
    });

    it('never counts or lists the Goals of another Workspace', async () => {
      const mine = await caller();
      const other = await caller();
      const myProject = await project(mine.workspaceId, 'Health');
      const otherProject = await project(other.workspaceId, 'Health');
      await goal(mine.workspaceId, myProject, 'Run');
      await goal(other.workspaceId, otherProject, 'Run');
      await goal(other.workspaceId, otherProject, 'Swim');

      const response = await counts(mine.token);

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        items: [{ projectId: myProject, goalCount: 1 }],
      });
      expect(JSON.stringify(response.body)).not.toContain(otherProject);
    });
  });

  describe('session (AC-4)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s', async (_n, token) => {
      const response = await counts(token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 session_expired for a session past its absolute limit', async () => {
      const user = await createUserWithWorkspace();
      const sessionId = await insertSession({
        userId: user.id,
        generation: 0,
        createdAt: START,
        absoluteExpiresAt: new Date(START.getTime() + 600_000),
        lastActivityAt: START,
      });
      const token = (
        await app
          .get(AccessTokenIssuer, { strict: false })
          .issue({ userId: user.id, sessionId, generation: 0 }, START)
      ).token;
      clock.set(new Date(START.getTime() + 600_000));

      const response = await counts(token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
    });
  });

  describe('route (AC-5)', () => {
    it('is answered by the counts, not by the :id UUID check', async () => {
      const user = await caller();

      const response = await counts(user.token);

      expect(response.status).toBe(200);
      expect(response.body.code).toBeUndefined();
    });

    it('still routes a Goal UUID to getGoal (404 for an unknown Goal, not counts)', async () => {
      const user = await caller();

      const response = await counts(
        user.token,
        `/api/v1/goals/${randomUUID()}`,
      );

      expect(response.status).toBe(404);
      expect(response.body.items).toBeUndefined();
    });
  });
});
