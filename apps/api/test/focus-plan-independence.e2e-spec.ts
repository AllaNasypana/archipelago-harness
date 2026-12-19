import { randomUUID } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { buildOpenApiDocument } from '../src/openapi.js';
import { contributionFullRowsOf } from './support/contribution-fixtures.js';
import { createE2eApp } from './support/e2e-app.js';
import { FakeClock } from './support/fake-clock.js';
import { FakePasswordHasher } from './support/fake-password-hasher.js';
import { postGoalAction, seedGoal } from './support/goal-transition-e2e.js';
import { cleanIdentity, closeIdentityDb } from './support/identity-fixtures.js';
import { insertProject } from './support/project-fixtures.js';
import { uniqueClientIp } from './support/throttle-fixtures.js';
import { getWith, weekCaller, type WeekCaller } from './support/week-e2e.js';
import { finalizeWeek, weekRowsOf } from './support/week-fixtures.js';
import { planFullRowsOf } from './support/weekly-plan-fixtures.js';

const PLANS = '/api/v1/focus/plans';
const EXPECTED = '/api/v1/focus/expected-attention';
const ATTENTION = '/api/v1/analytics/weeks';
const CONTRIBUTIONS = '/api/v1/contributions';
const GOALS = '/api/v1/goals';
const PROJECTS = '/api/v1/projects';
// 2026-03-18 is a Wednesday; W is its Monday, W1 the next one.
const OPEN_NOW = new Date('2026-03-18T12:00:00.000Z');
const FINAL_NOW = new Date('2026-03-25T12:00:00.000Z');
const W = '2026-03-16';
const W1 = '2026-03-23';
const DATE_IN_W = '2026-03-17';
const DATE_IN_W1 = '2026-03-24';

type Mode = 'open' | 'finalized';
type Body = Record<string, unknown>;
type GoalEntry = Body & { goalId: string };
/** The plan read (`plan.goals`) or its History (`items[].goals`). */
interface PlanRead {
  plan?: { goals: GoalEntry[] };
  items?: { goals: GoalEntry[] }[];
}

interface Base {
  user: WeekCaller;
  bystander: WeekCaller;
  projectA: string;
  projectB: string;
  goalA: string;
  goalB: string;
  /** The Contribution of the finalized week W (finalized base only). */
  contributionW?: string;
}

interface Capture {
  rows: unknown;
  bystander: unknown;
  plan: PlanRead;
  history: PlanRead;
  expected: number[];
  contributions: unknown;
  tracked: number;
}

interface Operation {
  name: string;
  ac: string;
  setup?: (base: Base, mode: Mode) => Promise<string | undefined>;
  run: (
    base: Base,
    mode: Mode,
    made: string | undefined,
  ) => request.Test | Promise<request.Response>;
  /**
   * The live fields of Goal A that every plan read and History version shows afterwards; an
   * operation without them leaves the plan read and History equal in full.
   */
  live?: Body;
  /** What the operation changed outside the plan, read afterwards. */
  check?: (base: Base) => Promise<void>;
  expectedAfter?: number[];
  contributions?: 'changed';
  tracked?: number;
}

describe('A saved plan stays untouched by Project, Goal, progress and Contribution changes (e2e, US-06-12-api)', () => {
  let app: INestApplication;
  let clock: FakeClock;

  beforeAll(async () => {
    clock = new FakeClock(OPEN_NOW);
    app = await createE2eApp({ clock, hasher: new FakePasswordHasher() });
  });

  afterAll(async () => {
    await cleanIdentity();
    await closeIdentityDb();
    await app?.close();
  });

  beforeEach(() => clock.set(OPEN_NOW));
  afterEach(() => cleanIdentity());

  const auth = (token: string, call: request.Test) =>
    call.set('Authorization', `Bearer ${token}`);
  const send = (
    method: 'post' | 'put' | 'patch' | 'delete',
    token: string,
    path: string,
    body?: object,
  ) => auth(token, request(app.getHttpServer())[method](path)).send(body);

  async function ok(response: request.Test | Promise<request.Response>) {
    const result = await response;
    expect(result.status).toBeGreaterThanOrEqual(200);
    expect(result.status).toBeLessThan(300);
    return result;
  }

  /** A Workspace (UTC) with two Projects, a Goal in each, and a v1 and v2 plan of week W. */
  async function seedWorkspace(): Promise<Omit<Base, 'bystander'>> {
    const user = await weekCaller(app);
    const workspaceId = user.workspaceId;
    const projectA = await insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const projectB = await insertProject({
      workspaceId,
      name: 'Career',
      nameKey: 'career',
      priority: 2,
    });
    const goalA = await seedGoal(
      { workspaceId, projectId: projectA },
      { name: 'Run', nameKey: 'run', priority: 2, progress: 100 },
    );
    const goalB = await seedGoal(
      { workspaceId, projectId: projectB },
      { name: 'Write', nameKey: 'write', priority: 2, progress: 40 },
    );
    await ok(
      send('post', user.token, `${PLANS}/${W}`, {
        version: 0,
        goals: [
          { goalId: goalA, plannedAttention: 60 },
          { goalId: goalB, plannedAttention: 40 },
        ],
      }),
    );
    await ok(
      send('put', user.token, `${PLANS}/${W}`, {
        version: 1,
        goals: [
          { goalId: goalB, plannedAttention: 30 },
          { goalId: goalA, plannedAttention: 70 },
        ],
      }),
    );
    return { user, projectA, projectB, goalA, goalB };
  }

  /** The base of a case: the open week W, or W finalized with the clock in W + 1. */
  async function seedBase(mode: Mode): Promise<Base> {
    const other = await seedWorkspace();
    const own = await seedWorkspace();
    const base: Base = { ...own, bystander: other.user };
    if (mode === 'open') return base;
    const made = await ok(
      send('post', own.user.token, CONTRIBUTIONS, {
        goalId: own.goalA,
        date: DATE_IN_W,
        durationMinutes: 30,
        requestId: randomUUID(),
      }),
    );
    clock.set(FINAL_NOW);
    const signedIn = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .set('X-Client-Ip', uniqueClientIp())
      .send({ email: own.user.email, password: 'pw' });
    expect(signedIn.status).toBe(200);
    const token = signedIn.body.accessToken as string;
    await finalizeWeek(own.user.workspaceId, W);
    const week = (await weekRowsOf(own.user.workspaceId)).find(
      (row) => row.week_start === W,
    );
    expect(week?.finalized).toBe(true);
    return {
      ...base,
      user: { ...own.user, token },
      contributionW: made.body.id as string,
    };
  }

  const capture = async (base: Base, mode: Mode): Promise<Capture> => {
    const { user, goalA, goalB } = base;
    const plan = await getWith(app, `${PLANS}/${W}`, user.token);
    const history = await getWith(app, `${PLANS}/${W}/versions`, user.token);
    const expected = await getWith(
      app,
      `${EXPECTED}?goalId=${goalA}&goalId=${goalB}`,
      user.token,
    );
    const attention = await getWith(
      app,
      `${ATTENTION}/${mode === 'open' ? W : W1}/attention`,
      user.token,
    );
    for (const response of [plan, history, expected, attention]) {
      expect(response.status).toBe(200);
    }
    return {
      rows: await planFullRowsOf(user.workspaceId),
      bystander: await planFullRowsOf(base.bystander.workspaceId),
      plan: plan.body,
      history: history.body,
      expected: expected.body.items.map(
        (item: { expectedAttention: number }) => item.expectedAttention,
      ),
      contributions: await contributionFullRowsOf(user.workspaceId),
      tracked: attention.body.trackedMinutes,
    };
  };

  const LIVE_FIELDS = [
    'name',
    'completed',
    'archived',
    'project',
    'needsReview',
    'needsReviewReasons',
    'causesNeedsReview',
  ];
  const goalsOf = (read: PlanRead): GoalEntry[] => [
    ...(read.plan?.goals ?? []),
    ...(read.items ?? []).flatMap((item) => item.goals),
  ];
  /** The plan read and History with the live fields of every Goal entry removed (D-06-03). */
  const stored = (read: PlanRead): unknown =>
    JSON.parse(JSON.stringify(read), (key, value) =>
      LIVE_FIELDS.includes(key) ? undefined : value,
    );

  function expectStoredPlanUnchanged(before: Capture, after: Capture) {
    expect(after.rows).toEqual(before.rows);
    expect(after.bystander).toEqual(before.bystander);
    expect(stored(after.plan)).toEqual(stored(before.plan));
    expect(stored(after.history)).toEqual(stored(before.history));
  }

  const tokenOf = (base: Base) => base.user.token;
  const readOf = async (path: string, base: Base) =>
    (await getWith(app, path, tokenOf(base))).body as Body;
  const date = (mode: Mode) => (mode === 'open' ? DATE_IN_W : DATE_IN_W1);
  const addContribution = (base: Base, mode: Mode, minutes: number) =>
    send('post', tokenOf(base), CONTRIBUTIONS, {
      goalId: base.goalA,
      date: date(mode),
      durationMinutes: minutes,
      requestId: randomUUID(),
    });
  const createdContribution = async (base: Base, mode: Mode) =>
    (await ok(addContribution(base, mode, 30))).body.id as string;
  const patchGoal = async (base: Base, body: Body) => {
    const goal = await readOf(`${GOALS}/${base.goalA}`, base);
    return send('patch', tokenOf(base), `${GOALS}/${base.goalA}`, {
      name: goal.name,
      priority: goal.priority,
      version: goal.version,
      ...body,
    });
  };
  const patchProjectA = async (base: Base, body: Body) => {
    const project = await readOf(`${PROJECTS}/${base.projectA}`, base);
    return send('patch', tokenOf(base), `${PROJECTS}/${base.projectA}`, {
      name: project.name,
      priority: project.priority,
      version: project.version,
      ...body,
    });
  };
  const projectAction = (base: Base, action: 'archive' | 'restore') =>
    send('post', tokenOf(base), `${PROJECTS}/${base.projectA}/${action}`);
  const goalAction = (
    base: Base,
    action: 'archive' | 'restore' | 'complete' | 'reopen',
  ) => postGoalAction(app, tokenOf(base), base.goalA, action);

  const operations: Operation[] = [
    {
      name: 'Project archive',
      ac: 'AC-1',
      run: (base) => projectAction(base, 'archive'),
      live: { archived: true, project: { archived: true } },
    },
    {
      name: 'Project restore',
      ac: 'AC-1',
      setup: async (base) => {
        await ok(goalAction(base, 'archive'));
        await ok(projectAction(base, 'archive'));
        return undefined;
      },
      run: (base) => projectAction(base, 'restore'),
      live: { archived: true, project: { archived: false } },
    },
    {
      name: 'Project restore, Goal archived with it',
      ac: 'AC-1',
      setup: async (base) => {
        await ok(projectAction(base, 'archive'));
        // US-06-22-api: the Project archive archived Goal A with it.
        expect((await readOf(`${GOALS}/${base.goalA}`, base)).archived).toBe(
          true,
        );
        return undefined;
      },
      run: (base) => projectAction(base, 'restore'),
      live: { archived: false, project: { archived: false } },
    },
    {
      name: 'Project priority',
      ac: 'AC-1',
      run: (base) => patchProjectA(base, { priority: 'P3' }),
      expectedAfter: [44, 56],
    },
    {
      name: 'Goal archive',
      ac: 'AC-2',
      run: (base) => goalAction(base, 'archive'),
      live: { archived: true },
    },
    {
      name: 'Goal restore',
      ac: 'AC-2',
      setup: async (base) => {
        await ok(goalAction(base, 'archive'));
        await ok(projectAction(base, 'archive'));
        await ok(projectAction(base, 'restore'));
        return undefined;
      },
      run: (base) => goalAction(base, 'restore'),
      live: { archived: false },
    },
    {
      name: 'Goal complete',
      ac: 'AC-2',
      run: (base) => goalAction(base, 'complete'),
      live: { completed: true },
    },
    {
      name: 'Goal reopen',
      ac: 'AC-2',
      setup: async (base) => {
        await ok(goalAction(base, 'complete'));
        return undefined;
      },
      run: (base) => goalAction(base, 'reopen'),
      live: { completed: false },
    },
    {
      name: 'Goal name edit',
      ac: 'AC-2',
      run: (base) => patchGoal(base, { name: 'Run further' }),
      live: { name: 'Run further' },
    },
    {
      name: 'Goal priority edit',
      ac: 'AC-2',
      run: (base) => patchGoal(base, { priority: 'P3' }),
      expectedAfter: [47, 53],
    },
    {
      name: 'Progress update',
      ac: 'AC-3',
      run: async (base) => {
        const goal = await readOf(`${GOALS}/${base.goalB}`, base);
        return send('patch', tokenOf(base), `${GOALS}/${base.goalB}/progress`, {
          progress: 60,
          version: goal.version,
        });
      },
      check: async (base) => {
        const goal = await readOf(`${GOALS}/${base.goalB}`, base);
        expect(goal.progress).toBe(60);
      },
    },
    {
      name: 'Contribution add',
      ac: 'AC-4',
      run: (base, mode) => addContribution(base, mode, 20),
      contributions: 'changed',
      tracked: 20,
    },
    {
      name: 'Contribution edit',
      ac: 'AC-4',
      setup: (base, mode) => createdContribution(base, mode),
      run: (base, mode, made) =>
        send('patch', tokenOf(base), `${CONTRIBUTIONS}/${made}`, {
          date: date(mode),
          durationMinutes: 45,
          version: 1,
        }),
      contributions: 'changed',
      tracked: 15,
    },
    {
      name: 'Contribution delete',
      ac: 'AC-4',
      setup: (base, mode) => createdContribution(base, mode),
      run: (base, _mode, made) =>
        send('delete', tokenOf(base), `${CONTRIBUTIONS}/${made}`),
      contributions: 'changed',
      tracked: -30,
    },
  ];

  describe.each<[Mode, string]>([
    ['open', ''],
    ['finalized', ' (AC-4)'],
  ])('against the %s week%s', (mode) => {
    it.each(
      operations.map((operation) => [operation.name, operation.ac, operation]),
    )(
      '%s leaves the stored plan equal and shows the live state (%s)',
      async (_name, _ac, operation) => {
        const base = await seedBase(mode);
        const made = await operation.setup?.(base, mode);
        const before = await capture(base, mode);
        expect(before.rows).toMatchObject({
          plans: [expect.anything()],
          versions: [expect.anything(), expect.anything()],
        });
        if (operation.expectedAfter) expect(before.expected).toEqual([55, 45]);

        await ok(operation.run(base, mode, made));
        const after = await capture(base, mode);

        expectStoredPlanUnchanged(before, after);
        if (!operation.live) {
          expect(after.plan).toEqual(before.plan);
          expect(after.history).toEqual(before.history);
        }
        const own = [...goalsOf(after.plan), ...goalsOf(after.history)].filter(
          (entry) => entry.goalId === base.goalA,
        );
        expect(own).toHaveLength(3);
        for (const entry of own) {
          expect(entry).toMatchObject(operation.live ?? {});
        }
        expect(after.expected).toEqual(
          operation.expectedAfter ?? before.expected,
        );
        expect(after.tracked - before.tracked).toBe(operation.tracked ?? 0);
        if (operation.contributions) {
          expect(after.contributions).not.toEqual(before.contributions);
        } else {
          expect(after.contributions).toEqual(before.contributions);
        }
        await operation.check?.(base);
      },
    );
  });

  describe('a Contribution dated in the finalized week W (AC-4)', () => {
    it.each([
      [
        'add',
        (base: Base) =>
          send('post', base.user.token, CONTRIBUTIONS, {
            goalId: base.goalA,
            date: DATE_IN_W,
            durationMinutes: 20,
            requestId: randomUUID(),
          }),
      ],
      [
        'edit',
        (base: Base) =>
          send(
            'patch',
            base.user.token,
            `${CONTRIBUTIONS}/${base.contributionW}`,
            { date: DATE_IN_W, durationMinutes: 45, version: 1 },
          ),
      ],
      [
        'delete',
        (base: Base) =>
          send(
            'delete',
            base.user.token,
            `${CONTRIBUTIONS}/${base.contributionW}`,
          ),
      ],
    ])(
      '%s answers 409 week_finalized and changes nothing (AC-4)',
      async (_n, run) => {
        const base = await seedBase('finalized');
        const before = await capture(base, 'finalized');

        const response = await run(base);

        expect(response.status).toBe(409);
        expect(response.body.code).toBe('week_finalized');
        const after = await capture(base, 'finalized');
        expectStoredPlanUnchanged(before, after);
        expect(after.contributions).toEqual(before.contributions);
      },
    );
  });

  describe('a saved plan has no route that changes or removes a version (AC-5)', () => {
    it('the OpenAPI document offers only get, post and put under /focus/plans and only get on versions (AC-5)', () => {
      const paths = Object.entries(
        buildOpenApiDocument(app).paths ?? {},
      ).filter(([path]) => path.includes('/focus/plans'));
      const versions = paths.filter(([path]) => path.endsWith('/versions'));

      expect(paths.length).toBeGreaterThan(0);
      expect(versions.length).toBeGreaterThan(0);
      for (const [, item] of paths) {
        for (const method of Object.keys(item)) {
          expect(['get', 'post', 'put']).toContain(method);
        }
      }
      for (const [, item] of versions) {
        expect(Object.keys(item)).toEqual(['get']);
      }
    });

    it.each(['patch', 'delete'] as const)(
      '%s of a version answers 404 route_not_found and changes nothing (AC-5)',
      async (method) => {
        const base = await seedBase('open');
        const before = await capture(base, 'open');

        const response = await send(
          method,
          base.user.token,
          `${PLANS}/${W}/versions/1`,
        );

        expect(response.status).toBe(404);
        expect(response.body.code).toBe('route_not_found');
        expectStoredPlanUnchanged(before, await capture(base, 'open'));
      },
    );
  });
});
