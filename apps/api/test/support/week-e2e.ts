import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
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

export const getWith = (
  app: INestApplication,
  path: string,
  token: string | undefined,
) => {
  const call = request(app.getHttpServer()).get(path);
  return token ? call.set('Authorization', `Bearer ${token}`) : call;
};
