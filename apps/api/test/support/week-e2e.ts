import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { FakeClock } from './fake-clock.js';
import { db } from './identity-fixtures.js';
import { createUserWithWorkspace } from './project-fixtures.js';
import { uniqueClientIp } from './throttle-fixtures.js';

export interface WeekCaller {
  id: string;
  email: string;
  workspaceId: string;
  token: string;
}

/**
 * A user whose Workspace owns exactly the given timezone entries (none by default: the
 * fixture's `UTC` entry is not written), signed in at the current clock (D-04-10).
 */
export async function weekCaller(
  app: INestApplication,
  entries: { timeZone: string; effectiveFromWeek: string }[] = [
    { timeZone: 'UTC', effectiveFromWeek: '2000-01-03' },
  ],
): Promise<WeekCaller> {
  const user = await createUserWithWorkspace({ withTimeZone: false });
  for (const entry of entries) {
    await db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, $2, $3::date)`,
      [user.workspaceId, entry.timeZone, entry.effectiveFromWeek],
    );
  }
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/sign-in')
    .set('X-Client-Ip', uniqueClientIp())
    .send({ email: user.email, password: 'pw' });
  expect(response.status).toBe(200);
  return { ...user, token: response.body.accessToken as string };
}

/** Well-formed and never current: for a week whose review cannot be read. */
export const ANY_CONFIRMATION = {
  reviewVersion: '0'.repeat(64),
  answersVersion: 0,
};

/** What a user confirms after reading the review and the answers of `week`. */
export async function confirmationOf(
  app: INestApplication,
  caller: WeekCaller,
  week: string,
): Promise<{ reviewVersion: string; answersVersion: number }> {
  const path = `/api/v1/reflections/weeks/${week}`;
  const review = await getWith(app, path, caller.token);
  expect(review.status).toBe(200);
  const { reviewVersion } = review.body as { reviewVersion: string };
  expect(reviewVersion).toMatch(/^[0-9a-f]{64}$/);
  const answers = await getWith(app, `${path}/answers`, caller.token);
  expect(answers.status).toBe(200);
  const { version } = answers.body as { version: number };
  return { reviewVersion, answersVersion: version };
}

/** Confirms version 1 of `week` with the clock on its Wednesday, then sets the clock back. */
export async function confirmIn(
  app: INestApplication,
  clock: FakeClock,
  token: string,
  week: string,
  goals: { goalId: string; plannedAttention: number }[],
): Promise<void> {
  const before = clock.now();
  const wednesday = new Date(`${week}T12:00:00.000Z`);
  wednesday.setUTCDate(wednesday.getUTCDate() + 2);
  clock.set(wednesday);
  try {
    const response = await request(app.getHttpServer())
      .post(`/api/v1/focus/plans/${week}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ version: 0, goals });
    expect(response.status).toBe(201);
  } finally {
    clock.set(before);
  }
}

export const getWith = (
  app: INestApplication,
  path: string,
  token: string | undefined,
) => {
  const call = request(app.getHttpServer()).get(path);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
};
