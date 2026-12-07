import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { goalRowsOf, goalTransitionsOf, insertGoal } from './goal-fixtures.js';
import { insertProject } from './project-fixtures.js';
import { createUserWithWorkspace } from './project-fixtures.js';
import { uniqueClientIp } from './throttle-fixtures.js';

export const GOALS = '/api/v1/goals';
export const V4 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

/** A signed-in user with a Workspace and one Project (Active unless `projectArchived`). */
export async function signedInCaller(
  app: INestApplication,
  options: { projectArchived?: boolean } = {},
) {
  const user = await createUserWithWorkspace();
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/sign-in')
    .set('X-Client-Ip', uniqueClientIp())
    .send({ email: user.email, password: 'pw' });
  expect(response.status).toBe(200);
  const projectId = await insertProject({
    workspaceId: user.workspaceId,
    name: 'Health',
    nameKey: 'health',
    priority: 1,
    archived: options.projectArchived,
  });
  return { ...user, projectId, token: response.body.accessToken as string };
}

export const postGoalAction = (
  app: INestApplication,
  token: string | undefined,
  id: string,
  action: 'archive' | 'restore' | 'complete' | 'reopen',
  body?: object,
) => {
  const call = request(app.getHttpServer()).post(`${GOALS}/${id}/${action}`);
  return (token ? call.set('Authorization', `Bearer ${token}`) : call).send(
    body,
  );
};

export const seedGoal = (
  user: { workspaceId: string; projectId: string },
  options: Partial<Parameters<typeof insertGoal>[0]> = {},
) =>
  insertGoal({
    workspaceId: user.workspaceId,
    projectId: user.projectId,
    name: 'Run',
    nameKey: 'run',
    priority: 2,
    ...options,
  });

/** The one Goal row of a Project plus its history, for before/after comparisons. */
export async function snapshotOf(projectId: string, goalId: string) {
  const row = (await goalRowsOf(projectId)).find((goal) => goal.id === goalId);
  return { row, history: await goalTransitionsOf(goalId) };
}
