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
} from '../../../../test/support/identity-fixtures.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';
import type { ProgressEventCursor } from '../application/progress-event-cursor.js';

const T0 = new Date('2026-03-04T05:06:07.123Z');
const at = (seconds: number) => new Date(T0.getTime() + seconds * 1000);
const id = (n: number) =>
  `00000000-0000-4000-8000-${n.toString().padStart(12, '0')}`;

describe('PrismaGoalRepository.progressEventPageOf (int, US-05-04-api AC-1, AC-2)', () => {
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
    const goal = (name: string) =>
      insertGoal({
        workspaceId: user.workspaceId,
        projectId,
        name,
        nameKey: name.toLowerCase(),
        priority: 2,
      });
    return { ...user, projectId, goalId: await goal('Run'), goal };
  }

  const event = (
    seeded: { workspaceId: string; goalId: string },
    occurredAt: Date,
    overrides: { id?: string; note?: string | null } = {},
  ) =>
    insertProgressEvent({
      workspaceId: seeded.workspaceId,
      goalId: seeded.goalId,
      previousProgress: 10,
      newProgress: 20,
      occurredAt,
      ...overrides,
    });

  const page = (
    seeded: { workspaceId: string; goalId: string },
    options: { after?: ProgressEventCursor | null; take?: number } = {},
  ) =>
    app.unitOfWork.run((tx) =>
      app.goals.progressEventPageOf(
        {
          goalId: seeded.goalId,
          workspaceId: seeded.workspaceId,
          after: options.after ?? null,
          take: options.take ?? 11,
        },
        tx,
      ),
    );

  it('answers the rows newest first with the stored fields, ms precision and a null Note (AC-1, AC-2)', async () => {
    const seeded = await seed();
    const older = await event(seeded, at(0), { note: null });
    const newer = await event(seeded, at(5), { note: 'After the run' });

    const result = await page(seeded);

    expect(result.rows).toEqual([
      {
        id: newer,
        previousProgress: 10,
        newProgress: 20,
        note: 'After the run',
        occurredAt: at(5),
      },
      {
        id: older,
        previousProgress: 10,
        newProgress: 20,
        note: null,
        occurredAt: at(0),
      },
    ]);
    expect(result.totalCount).toBe(2);
  });

  it('orders Events of the same instant by id descending (AC-1)', async () => {
    const seeded = await seed();
    for (const n of [2, 5, 1, 4, 3]) await event(seeded, at(0), { id: id(n) });

    const result = await page(seeded);

    expect(result.rows.map((row) => row.id)).toEqual([5, 4, 3, 2, 1].map(id));
  });

  it('returns at most take rows and the count of all of them (AC-1)', async () => {
    const seeded = await seed();
    for (let n = 0; n < 7; n++) await event(seeded, at(n));

    const result = await page(seeded, { take: 3 });

    expect(result.rows.map((row) => row.occurredAt)).toEqual([
      at(6),
      at(5),
      at(4),
    ]);
    expect(result.totalCount).toBe(7);
  });

  it('pages by keyset across equal occurred_at without a repeat or a skip (AC-1)', async () => {
    const seeded = await seed();
    const expected: string[] = [];
    // Three instants, three Events each, ids interleaved across the instants.
    for (const [seconds, ids] of [
      [20, [9, 7, 8]],
      [10, [6, 4, 5]],
      [0, [3, 1, 2]],
    ] as const) {
      for (const n of ids) await event(seeded, at(seconds), { id: id(n) });
    }
    expected.push(...[9, 8, 7, 6, 5, 4, 3, 2, 1].map(id));

    const seen: string[] = [];
    let after: ProgressEventCursor | null = null;
    for (let guard = 0; guard < 10; guard++) {
      const result = await page(seeded, { after, take: 4 });
      expect(result.totalCount).toBe(9);
      const kept = result.rows.slice(0, 3);
      seen.push(...kept.map((row) => row.id));
      if (result.rows.length <= 3) break;
      const last = kept.at(-1)!;
      after = { occurredAt: last.occurredAt, id: last.id };
    }

    expect(seen).toEqual(expected);
  });

  it('counts all Events of the Goal whatever the cursor (AC-1)', async () => {
    const seeded = await seed();
    for (let n = 0; n < 5; n++) await event(seeded, at(n));

    const result = await page(seeded, {
      after: { occurredAt: at(2), id: id(999) },
    });

    expect(result.rows.map((row) => row.occurredAt)).toEqual([at(1), at(0)]);
    expect(result.totalCount).toBe(5);
  });

  it('answers no row and a zero count for a Goal with no Event (AC-1)', async () => {
    const seeded = await seed();

    await expect(page(seeded)).resolves.toEqual({ rows: [], totalCount: 0 });
  });

  it('answers no row and the full count for a cursor past the last Event (AC-1)', async () => {
    const seeded = await seed();
    for (let n = 0; n < 3; n++) await event(seeded, at(n));

    const result = await page(seeded, {
      after: { occurredAt: at(0), id: id(0) },
    });

    expect(result).toEqual({ rows: [], totalCount: 3 });
  });

  it("leaves another Goal's and another Workspace's Events out of rows and count (AC-1)", async () => {
    const seeded = await seed();
    const otherGoalId = await seeded.goal('Swim');
    const stranger = await seed();
    await event(seeded, at(0));
    await event({ ...seeded, goalId: otherGoalId }, at(1));
    await event(stranger, at(2));

    const result = await page(seeded);

    expect(result.rows.map((row) => row.occurredAt)).toEqual([at(0)]);
    expect(result.totalCount).toBe(1);
  });

  it('filters by the Workspace as well: a foreign Workspace sees nothing of the Goal (AC-1)', async () => {
    const seeded = await seed();
    const stranger = await seed();
    await event(seeded, at(0));

    const result = await page({
      workspaceId: stranger.workspaceId,
      goalId: seeded.goalId,
    });

    expect(result).toEqual({ rows: [], totalCount: 0 });
  });
});
