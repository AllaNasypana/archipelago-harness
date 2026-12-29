import { randomUUID } from 'node:crypto';
import {
  insertGoal,
  insertProgressEvent,
} from '../../../../test/support/goal-fixtures.js';
import {
  cleanIdentity,
  closeIdentityDb,
} from '../../../../test/support/identity-fixtures.js';
import {
  compileGoalsTestModule,
  type GoalsTestApp,
} from '../../../../test/support/goals-test-module.js';
import {
  createUserWithWorkspace,
  insertProject,
} from '../../../../test/support/project-fixtures.js';

const FROM = new Date('2026-03-02T00:00:00.000Z');
const BEFORE = new Date('2026-03-09T00:00:00.000Z');
const BEFORE_WEEK = new Date('2026-02-25T12:00:00.000Z');
const IN_WEEK = new Date('2026-03-04T12:00:00.000Z');
const msBefore = (instant: Date) => new Date(instant.getTime() - 1);

describe('GoalReferences: progress in a week on PostgreSQL (int, US-08-03-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function workspace() {
    const user = await createUserWithWorkspace();
    const { workspaceId } = user;
    const projectId = await insertProject({
      workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    let count = 0;
    const goal = (
      options: Partial<Parameters<typeof insertGoal>[0]> = {},
    ): Promise<string> => {
      count += 1;
      return insertGoal({
        workspaceId,
        projectId,
        name: `Goal ${count}`,
        nameKey: `goal ${count}`,
        priority: 2,
        ...options,
      });
    };
    const event = (
      goalId: string,
      newProgress: number,
      occurredAt: Date,
      options: { id?: string; previousProgress?: number } = {},
    ) =>
      insertProgressEvent({
        workspaceId,
        goalId,
        previousProgress: options.previousProgress ?? 0,
        newProgress,
        occurredAt,
        id: options.id,
      });
    return { caller: { userId: user.id, workspaceId }, goal, event };
  }
  type Seeded = Awaited<ReturnType<typeof workspace>>;

  const startAndEnd = (seeded: Seeded, goalIds: string[]) =>
    app.unitOfWork.run((tx) =>
      app.goalReferences.startAndEndProgressOf(
        { caller: seeded.caller, goalIds, from: FROM, before: BEFORE },
        tx,
      ),
    );

  it('takes the last value before each boundary, an Event at a boundary not being before it (AC-1)', async () => {
    const seeded = await workspace();
    const goalId = await seeded.goal();
    await seeded.event(goalId, 10, msBefore(FROM));
    await seeded.event(goalId, 20, FROM);
    await seeded.event(goalId, 30, msBefore(BEFORE));
    await seeded.event(goalId, 40, BEFORE);

    await expect(startAndEnd(seeded, [goalId])).resolves.toEqual(
      new Map([[goalId, { start: 10, end: 30 }]]),
    );
  });

  it.each([
    ['the lower ID first', false, 70, 30],
    ['the greater ID first', true, 30, 70],
  ])(
    'takes the value of the greater ID of two Events with one timestamp, inserted %s (AC-1)',
    async (_name, greaterFirst, lowerValue, greaterValue) => {
      const seeded = await workspace();
      const goalId = await seeded.goal();
      const [lower, greater] = [randomUUID(), randomUUID()].sort() as [
        string,
        string,
      ];
      const rows: [string, number][] = [
        [lower, lowerValue],
        [greater, greaterValue],
      ];
      if (greaterFirst) rows.reverse();
      for (const [id, value] of rows) {
        await seeded.event(goalId, value, BEFORE_WEEK, { id });
      }

      await expect(startAndEnd(seeded, [goalId])).resolves.toEqual(
        new Map([[goalId, { start: greaterValue, end: greaterValue }]]),
      );
    },
  );

  it('gives each Goal its own values in one call, and 0 without an Event or for another Workspace (AC-1)', async () => {
    const seeded = await workspace();
    const other = await workspace();
    const [moved, started, untouched] = [
      await seeded.goal(),
      await seeded.goal(),
      await seeded.goal(),
    ];
    const foreign = await other.goal();
    await seeded.event(moved, 20, BEFORE_WEEK);
    await seeded.event(moved, 35, IN_WEEK, { previousProgress: 20 });
    await seeded.event(started, 50, IN_WEEK);
    await other.event(foreign, 60, BEFORE_WEEK);
    await other.event(foreign, 65, IN_WEEK, { previousProgress: 60 });

    await expect(
      startAndEnd(seeded, [moved, started, untouched, foreign]),
    ).resolves.toEqual(
      new Map([
        [moved, { start: 20, end: 35 }],
        [started, { start: 0, end: 50 }],
        [untouched, { start: 0, end: 0 }],
        [foreign, { start: 0, end: 0 }],
      ]),
    );
  });

  it('gives once each Goal of the Workspace, in any state, with an Event from the start to before the end (AC-4)', async () => {
    const seeded = await workspace();
    const other = await workspace();
    const atStart = await seeded.goal();
    const atEnd = await seeded.goal();
    const earlier = await seeded.goal();
    const twice = await seeded.goal();
    const completed = await seeded.goal({ status: 'completed' });
    const archived = await seeded.goal({ archived: true });
    await seeded.goal();
    await seeded.event(atStart, 10, FROM);
    await seeded.event(atEnd, 10, BEFORE);
    await seeded.event(earlier, 10, msBefore(FROM));
    await seeded.event(twice, 10, IN_WEEK);
    await seeded.event(twice, 20, msBefore(BEFORE), { previousProgress: 10 });
    await seeded.event(completed, 100, IN_WEEK);
    await seeded.event(archived, 10, IN_WEEK);
    await other.event(await other.goal(), 10, IN_WEEK);

    const ids = await app.unitOfWork.run((tx) =>
      app.goalReferences.goalIdsWithProgressIn(
        { caller: seeded.caller, from: FROM, before: BEFORE },
        tx,
      ),
    );

    expect([...ids].sort()).toEqual(
      [atStart, twice, completed, archived].sort(),
    );
  });
});
