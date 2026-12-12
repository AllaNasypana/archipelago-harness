import {
  insertGoal,
  insertProgressEvent,
} from '../../../../test/support/goal-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import {
  insertWeek,
  weekRowsOf,
} from '../../../../test/support/week-fixtures.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { parseProgressEventCursor } from './progress-event-cursor.js';

// The Workspace is UTC until America/New_York takes over from Monday 2026-11-02; that Monday
// starts at 05:00Z in New York, so 2026-11-02T02:00Z is the D-05-07 gap (still the UTC entry).
const FINALIZED_WEEK = '2026-10-12';
const OPEN_WEEK = '2026-11-02';
const IN_FINALIZED_WEEK = new Date('2026-10-14T10:00:00.000Z');
const IN_GAP = new Date('2026-11-02T02:00:00.000Z');
const IN_NEW_YORK = new Date('2026-11-03T12:00:00.000Z');

describe('ListGoalProgressEvents (int, US-05-04-api AC-1, AC-3, AC-4)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed() {
    const user = await createUserWithWorkspace();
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
    return { ...user, projectId, goalId };
  }

  const event = (
    seeded: { workspaceId: string; goalId: string },
    occurredAt: Date,
  ) =>
    insertProgressEvent({
      workspaceId: seeded.workspaceId,
      goalId: seeded.goalId,
      previousProgress: 10,
      newProgress: 20,
      occurredAt,
    });

  async function seedMixed() {
    const seeded = await seed();
    await db().query(
      `INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
       VALUES ($1, 'America/New_York', $2::date)`,
      [seeded.workspaceId, OPEN_WEEK],
    );
    await insertWeek(seeded.workspaceId, FINALIZED_WEEK, true);
    await event(seeded, IN_FINALIZED_WEEK);
    await event(seeded, IN_GAP);
    await event(seeded, IN_NEW_YORK);
    return seeded;
  }

  const list = (
    seeded: { id: string; goalId: string },
    options: { limit?: number; after?: string | null } = {},
  ) =>
    app.listGoalProgressEvents.execute({
      userId: seeded.id,
      goalId: seeded.goalId,
      limit: options.limit ?? 10,
      after: options.after ? parseProgressEventCursor(options.after) : null,
    });

  it('marks each Event by its own week and labels it with the timezone that owns its instant (AC-3)', async () => {
    const seeded = await seedMixed();

    const page = await list(seeded);

    expect(
      page.items.map(({ occurredAt, weekStart, timeZone, finalized }) => ({
        occurredAt,
        weekStart,
        timeZone,
        finalized,
      })),
    ).toEqual([
      {
        occurredAt: IN_NEW_YORK,
        weekStart: OPEN_WEEK,
        timeZone: 'America/New_York',
        finalized: false,
      },
      {
        occurredAt: IN_GAP,
        weekStart: OPEN_WEEK,
        timeZone: 'UTC',
        finalized: false,
      },
      {
        occurredAt: IN_FINALIZED_WEEK,
        weekStart: FINALIZED_WEEK,
        timeZone: 'UTC',
        finalized: true,
      },
    ]);
    expect(page.nextCursor).toBeNull();
    expect(page.totalCount).toBe(3);
  });

  it('creates no week row and keeps the seeded one as it was (AC-3)', async () => {
    const seeded = await seedMixed();

    await list(seeded);

    expect(await weekRowsOf(seeded.workspaceId)).toEqual([
      { week_start: FINALIZED_WEEK, finalized: true },
    ]);
  });

  it('answers totalCount of all Events on every page and follows nextCursor to the end (AC-1)', async () => {
    const seeded = await seedMixed();

    const first = await list(seeded, { limit: 2 });
    const second = await list(seeded, { limit: 2, after: first.nextCursor });

    expect(first.items.map((item) => item.occurredAt)).toEqual([
      IN_NEW_YORK,
      IN_GAP,
    ]);
    expect(first.nextCursor).not.toBeNull();
    expect(first.totalCount).toBe(3);
    expect(second.items.map((item) => item.occurredAt)).toEqual([
      IN_FINALIZED_WEEK,
    ]);
    expect(second.items[0]).toMatchObject({
      weekStart: FINALIZED_WEEK,
      finalized: true,
    });
    expect(second.nextCursor).toBeNull();
    expect(second.totalCount).toBe(3);
  });

  it('answers an empty page with a zero count for a new Goal (AC-1)', async () => {
    const seeded = await seed();

    await expect(list(seeded)).resolves.toEqual({
      items: [],
      nextCursor: null,
      totalCount: 0,
    });
  });

  it('refuses a Goal of another Workspace and an unknown Goal (AC-4)', async () => {
    const seeded = await seed();
    const stranger = await seed();

    await expect(
      list({ id: stranger.id, goalId: seeded.goalId }),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
    await expect(
      list({ id: seeded.id, goalId: '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c99' }),
    ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
  });
});
