import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { weekAfter, weekContaining } from '../src/modules/weeks/domain/week.js';
import { moveBack, shiftDate } from './support/account-rows.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { getWith, weekCaller } from './support/week-e2e.js';

// The real time: Projects and Goals take their creation time from the database.
const NOW = new Date();
const TODAY = NOW.toISOString().slice(0, 10);
const W = weekContaining(NOW, 'UTC');
const P = weekAfter(W, -1);

describe('an account moved back one week (e2e, US-00-41-api)', () => {
  let app: INestApplication;
  const clock = new FakeClock(NOW);

  beforeAll(async () => {
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  afterEach(cleanIdentity);

  const send = (
    method: 'post' | 'patch',
    path: string,
    token: string,
    body: object,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1${path}`)
      .set('Authorization', `Bearer ${token}`)
      .send(body);
  const read = (path: string, token: string) =>
    getWith(app, `/api/v1${path}`, token);

  /** An account whose first week is the current one, with all its data made over HTTP. */
  async function account() {
    const user = await weekCaller(app, [
      { timeZone: 'UTC', effectiveFromWeek: W },
    ]);
    const { token } = user;
    const project = await send('post', '/projects', token, {
      name: 'Health',
      priority: 'P1',
    });
    expect(project.status).toBe(201);
    const goal = await send('post', '/goals', token, {
      projectId: project.body.id as string,
      name: 'Run',
      priority: 'P2',
    });
    expect(goal.status).toBe(201);
    const goalId = goal.body.id as string;
    const plan = { version: 0, goals: [{ goalId, plannedAttention: 60 }] };
    expect((await send('post', `/focus/plans/${W}`, token, plan)).status).toBe(
      201,
    );
    const contribution = () => ({
      goalId,
      date: TODAY,
      durationMinutes: 45,
      requestId: randomUUID(),
    });
    expect(
      (await send('post', '/contributions', token, contribution())).status,
    ).toBe(201);
    const progress = await send('patch', `/goals/${goalId}/progress`, token, {
      progress: 30,
      version: goal.body.version as number,
    });
    expect(progress.status).toBe(200);
    return {
      ...user,
      goalId,
      plan,
      contribution,
      goalVersion: progress.body.version as number,
    };
  }

  it('reads as a real past week (AC-1)', async () => {
    const user = await account();

    await moveBack(user.email, 1, clock.now());

    const dashboard = await read(
      '/analytics/dashboard?period=previous',
      user.token,
    );
    expect(dashboard.body).toMatchObject({
      weekStart: P,
      finalization: 'not_finalized',
      trackedMinutes: 45,
      current: {
        goals: [{ goalId: user.goalId, plannedAttention: 60, minutes: 45 }],
      },
    });
    const plan = await read(`/focus/plans/${P}`, user.token);
    expect(plan.body).toMatchObject({
      weekStart: P,
      plan: { goals: [{ goalId: user.goalId, plannedAttention: 60 }] },
    });
    // Without a range the list answers the current week only (FR-023).
    const contributions = await read(
      `/contributions?from=${P}&to=${shiftDate(P, 6)}`,
      user.token,
    );
    expect(contributions.body.items).toMatchObject([
      { date: shiftDate(TODAY, -7), durationMinutes: 45 },
    ]);
    const events = await read(
      `/goals/${user.goalId}/progress-events`,
      user.token,
    );
    expect(events.body.items).toMatchObject([
      {
        occurredAt: new Date(NOW.getTime() - 7 * 86_400_000).toISOString(),
        weekStart: P,
      },
    ]);
  });

  it('leaves the current week open for a new plan, Contribution and progress (AC-2)', async () => {
    const user = await account();

    await moveBack(user.email, 1, clock.now());

    const current = await read(`/focus/plans/${W}`, user.token);
    expect(current.body).toMatchObject({ weekStart: W, plan: null });
    const plan = await send('post', `/focus/plans/${W}`, user.token, user.plan);
    expect(plan.status).toBe(201);
    const contribution = await send(
      'post',
      '/contributions',
      user.token,
      user.contribution(),
    );
    expect(contribution.status).toBe(201);
    const progress = await send(
      'patch',
      `/goals/${user.goalId}/progress`,
      user.token,
      {
        progress: 50,
        version: user.goalVersion,
      },
    );
    expect(progress.status).toBe(200);
  });
});
