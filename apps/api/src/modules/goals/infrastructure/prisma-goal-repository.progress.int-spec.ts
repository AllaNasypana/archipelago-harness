import {
  goalRowsOf,
  insertGoal,
  progressEventsOf,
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
import type { NewProgressEvent } from '../application/goal-repository.js';

const AT = new Date('2026-03-04T05:06:07.123Z');
const LATER = new Date('2026-03-05T05:06:07.123Z');

describe('PrismaGoalRepository.setProgress / appendProgressEvent (int, US-05-02-api)', () => {
  let app: GoalsTestApp;

  beforeEach(async () => {
    app = await compileGoalsTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.moduleRef.close();
  });

  afterAll(closeIdentityDb);

  async function seed(options: Partial<Parameters<typeof insertGoal>[0]> = {}) {
    const user = await createUserWithWorkspace();
    const projectId = await insertProject({
      workspaceId: user.workspaceId,
      name: 'Health',
      nameKey: 'health',
      priority: 1,
    });
    const id = await insertGoal({
      workspaceId: user.workspaceId,
      projectId,
      name: 'Run',
      nameKey: 'run',
      priority: 2,
      progress: 40,
      ...options,
    });
    return { ...user, projectId, id };
  }

  const setProgress = (fields: {
    id: string;
    version: number;
    previousProgress: number;
    progress: number;
  }) => app.unitOfWork.run((tx) => app.goals.setProgress(fields, tx));

  const append = (event: NewProgressEvent) =>
    app.unitOfWork.run((tx) => app.goals.appendProgressEvent(event, tx));

  const eventOf = (
    seeded: { id: string; workspaceId: string },
    overrides: Partial<NewProgressEvent> = {},
  ): NewProgressEvent => ({
    workspaceId: seeded.workspaceId,
    goalId: seeded.id,
    previousProgress: 40,
    newProgress: 60,
    note: 'After the run',
    occurredAt: AT,
    ...overrides,
  });

  describe('setProgress (AC-1, AC-4)', () => {
    it('writes progress, version + 1 and updated_at, keeps status and archive state, and returns the view (AC-1)', async () => {
      const seeded = await seed({
        description: 'Notes',
        deadline: '2026-06-15',
      });
      const [before] = await goalRowsOf(seeded.projectId);

      const view = await setProgress({
        id: seeded.id,
        version: 1,
        previousProgress: 40,
        progress: 60,
      });

      const [after] = await goalRowsOf(seeded.projectId);
      expect(view).toEqual({
        id: seeded.id,
        projectId: seeded.projectId,
        name: 'Run',
        description: 'Notes',
        priority: 'P2',
        status: 'active',
        archived: false,
        archivedWithProject: false,
        progress: 60,
        deadline: '2026-06-15',
        version: 2,
        createdAt: before!.created_at,
      });
      expect(after).toMatchObject({
        progress: 60,
        version: 2,
        status: 'active',
        archived_at: null,
        name: 'Run',
        deadline: '2026-06-15',
      });
      expect(after!.updated_at.getTime()).toBeGreaterThanOrEqual(
        before!.updated_at.getTime(),
      );
    });

    it('writes 100 and keeps the Goal Active (AC-1, BR-010)', async () => {
      const seeded = await seed({ progress: 99 });

      const view = await setProgress({
        id: seeded.id,
        version: 1,
        previousProgress: 99,
        progress: 100,
      });

      expect(view).toMatchObject({ progress: 100, status: 'active' });
      expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
        progress: 100,
        status: 'active',
      });
    });

    it('answers null for a stale version and leaves the row unchanged (AC-4)', async () => {
      const seeded = await seed();
      const before = await goalRowsOf(seeded.projectId);

      const view = await setProgress({
        id: seeded.id,
        version: 2,
        previousProgress: 40,
        progress: 60,
      });

      expect(view).toBeNull();
      expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    });

    it('answers null for the current version but another stored progress and leaves the row unchanged (AC-4)', async () => {
      const seeded = await seed();
      const before = await goalRowsOf(seeded.projectId);

      const view = await setProgress({
        id: seeded.id,
        version: 1,
        previousProgress: 30,
        progress: 60,
      });

      expect(view).toBeNull();
      expect(await goalRowsOf(seeded.projectId)).toEqual(before);
    });

    it('answers null for an unknown id (AC-4)', async () => {
      const seeded = await seed();

      const view = await setProgress({
        id: '9a8b7c6d-8a6f-4c52-9b1a-2f7f2d0a1c99',
        version: 1,
        previousProgress: 40,
        progress: 60,
      });

      expect(view).toBeNull();
      expect((await goalRowsOf(seeded.projectId))[0]).toMatchObject({
        progress: 40,
        version: 1,
      });
    });

    it.each<[string, Partial<Parameters<typeof insertGoal>[0]>]>([
      ['an Archived Goal', { archived: true }],
      ['a Completed Goal', { status: 'completed' as const, progress: 100 }],
      [
        'an Archived and Completed Goal',
        { archived: true, status: 'completed' as const, progress: 100 },
      ],
    ])(
      'answers null for %s with the current version and progress and leaves the row unchanged (AC-1, AC-2, AC-5)',
      async (_label, options) => {
        const seeded = await seed(options);
        const before = await goalRowsOf(seeded.projectId);

        const view = await setProgress({
          id: seeded.id,
          version: 1,
          previousProgress: options.progress ?? 40,
          progress: 20,
        });

        expect(view).toBeNull();
        expect(await goalRowsOf(seeded.projectId)).toEqual(before);
      },
    );
  });

  describe('appendProgressEvent (AC-1, AC-3)', () => {
    it('writes one row with every column, the Note and occurred_at exact to the millisecond (AC-1)', async () => {
      const seeded = await seed();

      await append(eventOf(seeded));

      expect(await progressEventsOf(seeded.id)).toEqual([
        {
          previous_progress: 40,
          new_progress: 60,
          note: 'After the run',
          occurred_at: AT,
          workspace_id: seeded.workspaceId,
        },
      ]);
    });

    it('stores a null Note as NULL (AC-1)', async () => {
      const seeded = await seed();

      await append(eventOf(seeded, { note: null }));

      expect((await progressEventsOf(seeded.id))[0]!.note).toBeNull();
    });

    it('keeps the Note text as is, with quotes, line breaks and a SQL fragment (AC-1)', async () => {
      const seeded = await seed();
      const note = "it's\n'); DROP TABLE app.goals; --";

      await append(eventOf(seeded, { note }));

      expect((await progressEventsOf(seeded.id))[0]!.note).toBe(note);
    });

    it('leaves the first Event deep-equal when a second one is appended (AC-3, BR-017)', async () => {
      const seeded = await seed();
      await append(eventOf(seeded));
      const first = await progressEventsOf(seeded.id);

      await append(
        eventOf(seeded, {
          previousProgress: 60,
          newProgress: 30,
          note: null,
          occurredAt: LATER,
        }),
      );

      const events = await progressEventsOf(seeded.id);
      expect(events).toHaveLength(2);
      expect(events[0]).toEqual(first[0]);
      expect(events[1]).toMatchObject({
        previous_progress: 60,
        new_progress: 30,
      });
    });

    it('refuses an Event of another Workspace with the composite foreign key (AC-1, ADR-011)', async () => {
      const seeded = await seed();
      const other = await createUserWithWorkspace();

      await expect(
        append(eventOf(seeded, { workspaceId: other.workspaceId })),
      ).rejects.toThrow();

      expect(await progressEventsOf(seeded.id)).toEqual([]);
    });
  });

  describe('the table CHECKs (AC-3)', () => {
    const insertRaw = (
      seeded: { id: string; workspaceId: string },
      previous: number,
      next: number,
    ) =>
      db().query(
        `INSERT INTO app.goal_progress_events
           (workspace_id, goal_id, previous_progress, new_progress, occurred_at)
         VALUES ($1, $2, $3, $4, now())`,
        [seeded.workspaceId, seeded.id, previous, next],
      );

    it.each([
      [40, 40, 'goal_progress_events_changed_check'],
      [0, 0, 'goal_progress_events_changed_check'],
      [100, 100, 'goal_progress_events_changed_check'],
      [-1, 50, 'goal_progress_events_previous_progress_check'],
      [101, 50, 'goal_progress_events_previous_progress_check'],
      [50, -1, 'goal_progress_events_new_progress_check'],
      [50, 101, 'goal_progress_events_new_progress_check'],
    ])(
      'refuses previous %j and new %j with %s',
      async (previous, next, constraint) => {
        const seeded = await seed();

        await expect(insertRaw(seeded, previous, next)).rejects.toMatchObject({
          constraint,
        });

        expect(await progressEventsOf(seeded.id)).toEqual([]);
      },
    );

    it.each([
      [0, 100],
      [100, 0],
      [99, 100],
    ])('accepts previous %j and new %j', async (previous, next) => {
      const seeded = await seed();

      await insertRaw(seeded, previous, next);

      expect(await progressEventsOf(seeded.id)).toHaveLength(1);
    });
  });
});
