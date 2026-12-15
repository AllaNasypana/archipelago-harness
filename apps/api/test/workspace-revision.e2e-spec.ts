import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { AccessTokenIssuer } from '../src/modules/identity/application/access-token-issuer.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { insertGoal } from './support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
  insertSession,
  revokeSession,
  sessionRows,
} from './support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from './support/project-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';

const REVISION = '/api/v1/workspace/revision';
const START = new Date('2026-03-18T12:00:00.000Z');

interface Document {
  paths: Record<
    string,
    Record<
      string,
      { operationId?: string; parameters?: unknown[]; requestBody?: unknown }
    >
  >;
}

describe('GET /api/v1/workspace/revision (e2e, US-05-13-api)', () => {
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

  const dbRevision = async (workspaceId: string): Promise<string> =>
    (
      await db().query<{ revision: string }>(
        'SELECT revision::text AS revision FROM app.workspaces WHERE id = $1',
        [workspaceId],
      )
    ).rows[0]!.revision;

  async function read(user: WeekCaller): Promise<string> {
    const response = await getWith(app, REVISION, user.token);
    expect(response.status).toBe(200);
    return (response.body as { revision: string }).revision;
  }

  const send = (user: WeekCaller, path: string, body: object) =>
    request(app.getHttpServer())
      .post(path)
      .set('Authorization', `Bearer ${user.token}`)
      .send(body);

  describe('the answer (AC-3)', () => {
    it('answers 200 no-store with exactly { revision }, equal to the stored value (AC-3)', async () => {
      const user = await weekCaller(app);

      const response = await getWith(app, REVISION, user.token);

      expect(response.status).toBe(200);
      expect(response.headers['cache-control']).toBe('no-store');
      expect(Object.keys(response.body as object)).toEqual(['revision']);
      expect((response.body as { revision: string }).revision).toMatch(
        /^[0-9]+$/,
      );
      expect(response.body).toEqual({
        revision: await dbRevision(user.workspaceId),
      });
    });

    it('answers the revision of the caller Workspace, ignoring a workspaceId in the query (AC-3, ADR-011)', async () => {
      const mine = await weekCaller(app);
      const other = await createUserWithWorkspace();
      await insertProject({
        workspaceId: other.workspaceId,
        name: 'Elsewhere',
        nameKey: 'elsewhere',
        priority: 1,
      });

      const response = await getWith(
        app,
        `${REVISION}?workspaceId=${other.workspaceId}`,
        mine.token,
      );

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        revision: await dbRevision(mine.workspaceId),
      });
      expect(await dbRevision(other.workspaceId)).not.toBe(
        await dbRevision(mine.workspaceId),
      );
    });

    it('changes after the user creates a Project through the API (AC-3)', async () => {
      const user = await weekCaller(app);
      const before = await read(user);

      const created = await send(user, '/api/v1/projects', {
        name: 'Health',
        priority: 'P1',
      });
      expect(created.status).toBe(201);

      expect(await read(user)).not.toBe(before);
    });

    it('stays the same after a repeated Archive of an archived Project (AC-3, ADR-016)', async () => {
      const user = await weekCaller(app);
      const projectId = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      });
      const first = await send(
        user,
        `/api/v1/projects/${projectId}/archive`,
        {},
      );
      expect(first.status).toBe(200);
      const afterFirst = await read(user);

      await send(user, `/api/v1/projects/${projectId}/archive`, {});

      expect(await read(user)).toBe(afterFirst);
      expect(afterFirst).not.toBe('0');
    });

    it('stays the same after a second Contribution create with the same requestId (AC-3, ADR-016)', async () => {
      const user = await weekCaller(app);
      const projectId = await insertProject({
        workspaceId: user.workspaceId,
        name: 'Health',
        nameKey: 'health',
        priority: 1,
      });
      const goalId = await insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name: 'Run',
        nameKey: 'run',
        priority: 2,
      });
      const before = await read(user);
      const body = {
        goalId,
        date: '2026-03-10',
        durationMinutes: 60,
        requestId: randomUUID(),
      };
      const first = await send(user, '/api/v1/contributions', body);
      expect(first.status).toBe(201);
      const afterFirst = await read(user);
      expect(afterFirst).not.toBe(before);

      await send(user, '/api/v1/contributions', body);

      expect(await read(user)).toBe(afterFirst);
    });

    it('takes no parameter and no body in the OpenAPI document (AC-3)', () => {
      const document = JSON.parse(
        JSON.stringify(buildOpenApiDocument(app)),
      ) as Document;

      const operation = document.paths[REVISION]?.get;

      expect(operation?.operationId).toBe('getWorkspaceRevision');
      expect(operation?.parameters ?? []).toEqual([]);
      expect(operation?.requestBody).toBeUndefined();
    });
  });

  describe('no valid session (AC-4)', () => {
    it.each([
      ['no token', undefined],
      ['a garbage token', 'garbage'],
    ])('answers 401 session_invalid with %s (AC-4)', async (_name, token) => {
      const response = await getWith(app, REVISION, token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 session_invalid for a revoked session (AC-4)', async () => {
      const user = await weekCaller(app);
      const [session] = await sessionRows(user.id);
      await revokeSession(session!.id, START);

      const response = await getWith(app, REVISION, user.token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_invalid' });
    });

    it('answers 401 session_expired for a session past its absolute limit (AC-4)', async () => {
      const user = await createUserWithWorkspace();
      const expiresAt = new Date(START.getTime() + 600_000);
      const sessionId = await insertSession({
        userId: user.id,
        generation: 0,
        createdAt: START,
        absoluteExpiresAt: expiresAt,
        lastActivityAt: START,
      });
      const { token } = await app
        .get(AccessTokenIssuer, { strict: false })
        .issue({ userId: user.id, sessionId, generation: 0 }, START);
      clock.set(expiresAt);

      const response = await getWith(app, REVISION, token);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ code: 'session_expired' });
    });
  });
});
