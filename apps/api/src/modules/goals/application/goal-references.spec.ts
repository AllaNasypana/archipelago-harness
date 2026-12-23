import {
  CALLER,
  CREATED_AT,
  GOAL_ID,
  PROJECT_ID,
  TX,
  setupReferences,
  type ReferencesOptions,
} from '../../../../test/support/goal-references-fakes.js';
import type { GoalRefusal } from './goal-references.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
} from '../domain/errors.js';

const DATE = '2026-03-10';
const lockForNew = (options: ReferencesOptions, date = DATE) => {
  const setup = setupReferences(options);
  return {
    ...setup,
    run: () =>
      setup.references.lockForNew(
        { goalId: GOAL_ID, date, caller: CALLER },
        TX,
      ),
  };
};
const lockForExisting = (
  options: ReferencesOptions,
  date: string | null = DATE,
) => {
  const setup = setupReferences(options);
  return {
    ...setup,
    run: () =>
      setup.references.lockForExisting(
        { goalId: GOAL_ID, date, caller: CALLER },
        TX,
      ),
  };
};
const HISTORY_CALLS = ['dayBounds', 'transitionsOf'];
const neverRead = (log: string[], names: string[]) =>
  names.forEach((name) => expect(log).not.toContain(name));

describe('GoalReferences.lockForNew (US-04-03-api AC-1, AC-2, AC-5)', () => {
  it('answers { goalId, projectId } for an Active, non-archived Goal (AC-1)', async () => {
    const { run } = lockForNew({});

    await expect(run()).resolves.toEqual({
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
    });
  });

  it('runs the steps in lock order: unlocked read, Project share, Goal share, day, history (AC-5, R7)', async () => {
    const { run, log } = lockForNew({
      goal: { createdAt: new Date('2026-03-01T00:00:00Z') },
    });

    await run();

    expect(log).toEqual([
      'findById',
      'lockOfChild',
      'findForShare',
      'dayBounds',
      'transitionsOf',
    ]);
  });

  it('passes the caller transaction and the caller to every call (AC-5)', async () => {
    const { run, calls } = lockForNew({});

    await run();

    expect(calls.map((call) => call.tx)).toEqual(calls.map(() => TX));
    expect(calls.find((call) => call.method === 'lockOfChild')!.args).toEqual([
      { projectId: PROJECT_ID, caller: CALLER },
    ]);
    expect(calls.find((call) => call.method === 'dayBounds')!.args).toEqual([
      CALLER.workspaceId,
      DATE,
    ]);
    expect(calls.find((call) => call.method === 'findForShare')!.args).toEqual([
      GOAL_ID,
    ]);
  });

  it.each<[string, ReferencesOptions, new () => Error]>([
    [
      'a Goal under an archived Project',
      { projectArchived: true },
      GoalProjectArchivedError,
    ],
    ['an archived Goal', { goal: { archived: true } }, GoalArchivedError],
    ['a Completed Goal', { goal: { status: 'completed' } }, GoalCompletedError],
    [
      'both archived: the Project reason wins',
      { projectArchived: true, goal: { archived: true } },
      GoalProjectArchivedError,
    ],
    [
      'Project archived and Goal Completed: the Project reason wins',
      { projectArchived: true, goal: { status: 'completed' } },
      GoalProjectArchivedError,
    ],
    [
      'Completed and archived: the archived reason wins',
      { goal: { status: 'completed', archived: true } },
      GoalArchivedError,
    ],
    [
      'everything at once: the Project reason wins',
      { projectArchived: true, goal: { status: 'completed', archived: true } },
      GoalProjectArchivedError,
    ],
  ])(
    'refuses %s with its own reason (AC-1)',
    async (_label, options, error) => {
      const { run } = lockForNew(options);

      const caught = await run().then(
        () => null,
        (reason: unknown) => reason,
      );

      expect((caught as Error).constructor).toBe(error);
    },
  );

  it('refuses on the current state before it reads any history (AC-1, epic 4 item 8)', async () => {
    const { run, log } = lockForNew({
      goal: { archived: true },
      transitions: [
        { kind: 'archived', occurredAt: new Date('2026-03-05T00:00:00Z') },
      ],
    });

    await expect(run()).rejects.toBeInstanceOf(GoalArchivedError);

    neverRead(log, HISTORY_CALLS);
  });

  it('throws GoalNotActiveOnDateError when the history has no Active part of the day (AC-2)', async () => {
    const { run } = lockForNew({
      transitions: [
        { kind: 'archived', occurredAt: new Date('2026-03-05T00:00:00Z') },
      ],
    });

    await expect(run()).rejects.toBeInstanceOf(GoalNotActiveOnDateError);
  });

  it('accepts a date on which the Goal was Active for part of the day, using the bounds of the day (AC-2)', async () => {
    const transitions = [
      {
        kind: 'archived' as const,
        occurredAt: new Date('2026-03-10T10:00:00Z'),
      },
      {
        kind: 'restored' as const,
        occurredAt: new Date('2026-03-12T00:00:00Z'),
      },
    ];

    await expect(lockForNew({ transitions }).run()).resolves.toBeDefined();
    await expect(
      lockForNew({ transitions }, '2026-03-11').run(),
    ).rejects.toBeInstanceOf(GoalNotActiveOnDateError);
  });

  it('uses the bounds `weeks` answers, not its own day arithmetic (AC-2)', async () => {
    // Tokyo 2026-03-10 ends at 2026-03-10T15:00Z; the Goal is archived at 2026-03-09T20:00Z.
    const transitions = [
      {
        kind: 'archived' as const,
        occurredAt: new Date('2026-03-09T20:00:00Z'),
      },
    ];
    const tokyoDay = {
      start: new Date('2026-03-09T15:00:00Z'),
      end: new Date('2026-03-10T15:00:00Z'),
    };

    await expect(
      lockForNew({ transitions, bounds: tokyoDay }).run(),
    ).resolves.toBeDefined();
    await expect(lockForNew({ transitions }).run()).rejects.toBeInstanceOf(
      GoalNotActiveOnDateError,
    );
  });

  it('skips the history when the day ends before created_at (AC-3)', async () => {
    const { run, log } = lockForNew({
      goal: { createdAt: new Date('2026-03-12T00:00:00Z') },
      transitions: [
        { kind: 'archived', occurredAt: new Date('2026-03-01T00:00:00Z') },
      ],
    });

    await expect(run()).resolves.toEqual({
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
    });

    expect(log).toContain('dayBounds');
    neverRead(log, ['transitionsOf']);
  });

  it('skips the history when the day ends exactly at created_at (AC-3)', async () => {
    const { run, log } = lockForNew({
      goal: { createdAt: new Date('2026-03-11T00:00:00Z') },
    });

    await run();

    neverRead(log, ['transitionsOf']);
  });

  it('reads the history when the day ends one millisecond after created_at (AC-2)', async () => {
    const { run, log } = lockForNew({
      goal: { createdAt: new Date('2026-03-10T23:59:59.999Z') },
    });

    await run();

    expect(log).toContain('transitionsOf');
  });

  it('still applies the current checks of a creation-after date (AC-3, AC-1)', async () => {
    const { run } = lockForNew({
      goal: {
        createdAt: new Date('2026-03-12T00:00:00Z'),
        status: 'completed',
      },
    });

    await expect(run()).rejects.toBeInstanceOf(GoalCompletedError);
  });

  it('answers 404 before any lock for an unknown Goal (AC-5)', async () => {
    const { run, log } = lockForNew({ goalWorkspaceId: null });

    await expect(run()).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);

    expect(log).toEqual(['findById']);
  });

  it('answers 403 before any lock for a Goal of another Workspace (AC-5)', async () => {
    const { run, log } = lockForNew({ goalWorkspaceId: 'ws-other' });

    await expect(run()).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);

    expect(log).toEqual(['findById']);
  });

  it('treats a Goal that vanished between the reads as an invariant breach: a plain Error (AC-5)', async () => {
    const { run, log } = lockForNew({ vanishes: true });

    const caught = await run().then(
      () => null,
      (reason: unknown) => reason,
    );

    expect((caught as Error).constructor).toBe(Error);
    expect(log).toEqual(['findById', 'lockOfChild', 'findForShare']);
  });
});

describe('GoalReferences.lockForExisting (US-04-03-api AC-2, AC-3, AC-4)', () => {
  it('refuses a Completed, non-archived Goal before any date check or history (AC-1, AC-3)', async () => {
    const { run, log } = lockForExisting({ goal: { status: 'completed' } });

    await expect(run()).rejects.toBeInstanceOf(GoalCompletedError);

    expect(log).toEqual(['findById', 'lockOfChild', 'findForShare']);
  });

  it.each<[string, ReferencesOptions, new () => Error]>([
    [
      'a Goal under an archived Project',
      { projectArchived: true },
      GoalProjectArchivedError,
    ],
    ['an archived Goal', { goal: { archived: true } }, GoalArchivedError],
    [
      'both archived: the Project reason wins',
      { projectArchived: true, goal: { archived: true } },
      GoalProjectArchivedError,
    ],
    [
      'Project archived and Goal Completed: the Project reason wins',
      { projectArchived: true, goal: { status: 'completed' } },
      GoalProjectArchivedError,
    ],
    [
      'an archived Completed Goal',
      { goal: { archived: true, status: 'completed' } },
      GoalArchivedError,
    ],
  ])(
    'refuses %s with its own reason (AC-3, AC-4)',
    async (_label, options, error) => {
      const { run, log } = lockForExisting(options);

      const caught = await run().then(
        () => null,
        (reason: unknown) => reason,
      );

      expect((caught as Error).constructor).toBe(error);
      neverRead(log, HISTORY_CALLS);
    },
  );

  it('runs no date check for date null (Delete): no day bounds, no history (AC-4)', async () => {
    const { run, log } = lockForExisting(
      {
        transitions: [
          { kind: 'archived', occurredAt: new Date('2026-03-05T00:00:00Z') },
        ],
      },
      null,
    );

    await expect(run()).resolves.toEqual({
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
    });

    expect(log).toEqual(['findById', 'lockOfChild', 'findForShare']);
  });

  it('still holds both locks for date null (AC-4, AC-5)', async () => {
    const { run, calls } = lockForExisting({}, null);

    await run();

    expect(calls.map((call) => call.method)).toEqual([
      'findById',
      'lockOfChild',
      'findForShare',
    ]);
  });

  it('revalidates the date from the history: a Reopened Goal is refused for a day it was Completed all day (AC-4)', async () => {
    const { run } = lockForExisting({
      transitions: [
        { kind: 'completed', occurredAt: new Date('2026-03-05T00:00:00Z') },
        { kind: 'reopened', occurredAt: new Date('2026-03-12T00:00:00Z') },
      ],
    });

    await expect(run()).rejects.toBeInstanceOf(GoalNotActiveOnDateError);
  });

  it('accepts a Reopened Goal for a date on which it was still Active (AC-4)', async () => {
    const { run } = lockForExisting(
      {
        transitions: [
          { kind: 'completed', occurredAt: new Date('2026-03-05T00:00:00Z') },
          { kind: 'reopened', occurredAt: new Date('2026-03-12T00:00:00Z') },
        ],
      },
      '2026-03-04',
    );

    await expect(run()).resolves.toEqual({
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
    });
  });

  it('skips the history for a date before creation, even for a Reopened Goal (AC-4)', async () => {
    const { run, log } = lockForExisting(
      {
        goal: { createdAt: new Date('2026-03-12T00:00:00Z') },
        transitions: [
          { kind: 'completed', occurredAt: new Date('2026-03-13T00:00:00Z') },
          { kind: 'reopened', occurredAt: new Date('2026-03-14T00:00:00Z') },
        ],
      },
      '2026-03-10',
    );

    await run();

    neverRead(log, ['transitionsOf']);
  });

  it('reads the history only after the current checks (AC-4)', async () => {
    const { run, log } = lockForExisting({
      projectArchived: true,
      goal: { createdAt: CREATED_AT },
    });

    await expect(run()).rejects.toBeInstanceOf(GoalProjectArchivedError);

    neverRead(log, HISTORY_CALLS);
  });

  it('answers 404 / 403 before any lock (AC-5)', async () => {
    const unknown = lockForExisting({ goalWorkspaceId: null });
    const foreign = lockForExisting({ goalWorkspaceId: 'ws-other' });

    await expect(unknown.run()).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    await expect(foreign.run()).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(unknown.log).toEqual(['findById']);
    expect(foreign.log).toEqual(['findById']);
  });
});

describe('GoalReferences.refOf (US-04-16-api AC-5)', () => {
  const refOf = (options: ReferencesOptions) => {
    const setup = setupReferences(options);
    return {
      ...setup,
      run: () =>
        setup.references.refOf({ goalId: GOAL_ID, caller: CALLER }, TX),
    };
  };

  it.each<[string, ReferencesOptions]>([
    ['an Active Goal', {}],
    ['an archived Goal', { goal: { archived: true } }],
    ['a Completed Goal', { goal: { status: 'completed' } }],
    ['a Goal of an archived Project', { projectArchived: true }],
  ])('answers { goalId, projectId } for %s (AC-5)', async (_label, options) => {
    const { run } = refOf(options);

    await expect(run()).resolves.toEqual({
      goalId: GOAL_ID,
      projectId: PROJECT_ID,
    });
  });

  it('only reads the Goal: no Project lock, no share lock, no day, no history (AC-5)', async () => {
    const { run, log, calls } = refOf({ goal: { archived: true } });

    await run();

    expect(log).toEqual(['findById']);
    expect(calls[0]!.tx).toBe(TX);
  });

  it('answers 404 for an unknown Goal and 403 for a Goal of another Workspace (AC-5)', async () => {
    await expect(refOf({ goalWorkspaceId: null }).run()).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    await expect(
      refOf({ goalWorkspaceId: 'ws-other' }).run(),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
  });
});

const G2 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c23';
const P2 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c12';
const GOAL_ROWS = [
  {
    id: GOAL_ID,
    name: 'Run',
    archived: false,
    completed: false,
    projectId: PROJECT_ID,
  },
  {
    id: G2,
    name: 'Read',
    archived: true,
    completed: true,
    projectId: P2,
  },
];
const PROJECT_ROWS = [
  { id: PROJECT_ID, name: 'Health', archived: false },
  { id: P2, name: 'Mind', archived: true },
];

describe('GoalReferences.idsOfProject (US-04-05-api AC-3, AC-5)', () => {
  it('answers the Goal IDs of the repository for the caller Workspace, in the caller transaction, with no lock (AC-3)', async () => {
    const { references, calls, log } = setupReferences({
      projectGoalIds: [GOAL_ID, G2],
    });

    await expect(
      references.idsOfProject({ projectId: PROJECT_ID, caller: CALLER }, TX),
    ).resolves.toEqual([GOAL_ID, G2]);

    expect(calls).toEqual([
      {
        method: 'repo.idsOfProject',
        args: [PROJECT_ID, CALLER.workspaceId],
        tx: TX,
      },
    ]);
    neverRead(log, ['findForShare', 'lockOfChild']);
  });

  it('answers [] when the repository finds no Goal: a foreign or unknown Project (AC-5)', async () => {
    const { references } = setupReferences({ projectGoalIds: [] });

    await expect(
      references.idsOfProject({ projectId: PROJECT_ID, caller: CALLER }, TX),
    ).resolves.toEqual([]);
  });
});

describe('GoalReferences.summariesOf (US-04-05-api AC-2, AC-5)', () => {
  it('answers an empty map and reads nothing for no IDs (AC-2)', async () => {
    const { references, log } = setupReferences({});

    const result = await references.summariesOf(
      { goalIds: [], caller: CALLER },
      TX,
    );

    expect(result.size).toBe(0);
    expect(log).toEqual([]);
  });

  it('reads Goals once and their distinct Projects once, composing the summaries (AC-2)', async () => {
    const { references, calls, log } = setupReferences({
      goalRows: [
        ...GOAL_ROWS,
        {
          id: 'g3',
          name: 'Walk',
          archived: false,
          completed: false,
          projectId: PROJECT_ID,
        },
      ],
      projectRows: PROJECT_ROWS,
    });

    const result = await references.summariesOf(
      { goalIds: [GOAL_ID, G2, 'g3'], caller: CALLER },
      TX,
    );

    expect(log).toEqual(['repo.summariesOf', 'projects.summariesOf']);
    expect(calls[0]!.args).toEqual([[GOAL_ID, G2, 'g3'], CALLER.workspaceId]);
    const projectRef = calls[1]!.args[0] as {
      projectIds: string[];
      caller: unknown;
    };
    expect([...projectRef.projectIds].sort()).toEqual([PROJECT_ID, P2].sort());
    expect(projectRef.caller).toEqual(CALLER);
    expect(calls.map((call) => call.tx)).toEqual([TX, TX]);
    expect(result.get(G2)).toEqual({
      id: G2,
      name: 'Read',
      archived: true,
      completed: true,
      project: { id: P2, name: 'Mind', archived: true },
    });
    expect(result.get(GOAL_ID)).toEqual({
      id: GOAL_ID,
      name: 'Run',
      archived: false,
      completed: false,
      project: { id: PROJECT_ID, name: 'Health', archived: false },
    });
  });

  it('throws a plain Error for a missing or foreign Goal ID: never 403 (AC-5)', async () => {
    const { references, log } = setupReferences({
      goalRows: GOAL_ROWS.slice(0, 1),
      projectRows: PROJECT_ROWS,
    });

    const error = await references
      .summariesOf({ goalIds: [GOAL_ID, G2], caller: CALLER }, TX)
      .then(
        () => null,
        (caught: unknown) => caught,
      );

    expect((error as Error).constructor).toBe(Error);
    expect(log).toContain('repo.summariesOf');
  });

  it('takes no lock, reads no day and no history (AC-2)', async () => {
    const { references, log } = setupReferences({
      goalRows: GOAL_ROWS.slice(0, 1),
      projectRows: PROJECT_ROWS,
    });

    await references.summariesOf({ goalIds: [GOAL_ID], caller: CALLER }, TX);

    neverRead(log, [
      'findForShare',
      'lockOfChild',
      'dayBounds',
      'transitionsOf',
    ]);
  });
});

describe('GoalReferences.lockForPlan (US-06-02-api AC-1, C3; US-06-04-api AC-1, AC-5)', () => {
  // Goals sent unsorted; `P1 < P2` and `G1 < G2 < G3`.
  const P1 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c01';
  const P2 = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c02';
  const G1 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c01';
  const G2 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c02';
  const G3 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c03';
  const goals = [
    { goalId: G3, projectId: P2 },
    { goalId: G1, projectId: P1 },
    { goalId: G2, projectId: P2 },
  ];
  const lockForPlan = (options: ReferencesOptions = {}) => {
    const setup = setupReferences(options);
    return {
      ...setup,
      run: () => setup.references.lockForPlan({ goals, caller: CALLER }, TX),
    };
  };

  it('locks the distinct Projects, then the Goals, one statement each (AC-1, C3, US-06-26-api AC-3)', async () => {
    const { run, calls } = lockForPlan();

    await run();

    // One statement each; the repository sorts the IDs, so only the set is the contract.
    expect(calls.map((call) => call.method)).toEqual([
      'lockOfChildren',
      'repo.findManyForShare',
    ]);
    const [projectRef] = calls[0]!.args as [{ projectIds: string[] }];
    expect([...projectRef.projectIds].sort()).toEqual([P1, P2]);
    expect(calls[0]!.args[0]).toMatchObject({ caller: CALLER });
    expect([...(calls[1]!.args[0] as string[])].sort()).toEqual([G1, G2, G3]);
  });

  it('passes the caller transaction to every call (AC-1)', async () => {
    const { run, calls } = lockForPlan();

    await run();

    expect(calls).toHaveLength(2);
    expect(calls.map((call) => call.tx)).toEqual(calls.map(() => TX));
  });

  it('reads no Goal, day or history: it locks the references it is given (AC-1)', async () => {
    const { run, log } = lockForPlan();

    await run();

    neverRead(log, ['findById', ...HISTORY_CALLS]);
  });

  it.each<[string, ReferencesOptions, GoalRefusal]>([
    ['an archived Goal', { goal: { archived: true } }, 'goal_archived'],
    ['a Completed Goal', { goal: { status: 'completed' } }, 'goal_completed'],
    [
      'a Goal under an archived Project',
      { projectArchived: true },
      'project_archived',
    ],
  ])(
    'returns the refusal of %s (AC-1, D-06-14)',
    async (_label, options, code) => {
      const { run } = lockForPlan(options);

      const refusals = await run();

      expect(
        [...refusals.entries()].sort(([a], [b]) => (a < b ? -1 : 1)),
      ).toEqual([G1, G2, G3].map((goalId) => [goalId, code]));
    },
  );

  it.each<[string, ReferencesOptions, GoalRefusal]>([
    [
      'Project archived, Goal archived and Completed',
      {
        projectArchived: true,
        goal: { archived: true, status: 'completed' },
      },
      'project_archived',
    ],
    [
      'Goal archived and Completed',
      { goal: { archived: true, status: 'completed' } },
      'goal_archived',
    ],
  ])(
    'gives one code, in the order Project archived, Goal archived, Completed: %s (AC-1, D-06-14)',
    async (_label, options, code) => {
      const { run } = lockForPlan(options);

      const refusals = await run();

      expect(new Set(refusals.values())).toEqual(new Set([code]));
      expect(refusals.size).toBe(3);
    },
  );

  it('returns only the refused Goals: an Active Goal of an Active Project is absent (AC-1)', async () => {
    const { run } = lockForPlan({
      goalById: { [G2]: { archived: true }, [G3]: { status: 'completed' } },
    });

    const refusals = await run();

    expect(
      [...refusals.entries()].sort(([a], [b]) => (a < b ? -1 : 1)),
    ).toEqual([
      [G2, 'goal_archived'],
      [G3, 'goal_completed'],
    ]);
    expect(refusals.has(G1)).toBe(false);
  });

  it('throws a plain Error when a Goal vanished before its share lock (AC-1)', async () => {
    const { run } = lockForPlan({ vanishes: true });

    const caught = await run().then(
      () => null,
      (reason: unknown) => reason,
    );

    expect(caught).toBeInstanceOf(Error);
    expect((caught as Error).message).toMatch(/missing/);
  });
});

describe('GoalReferences.lockForPlan with 100 Goals (US-06-26-api AC-3)', () => {
  const idOf = (prefix: string, i: number) =>
    `${prefix}-8a6f-4c52-9b1a-2f7f2d0a${String(i).padStart(4, '0')}`;
  const goals = Array.from({ length: 100 }, (_, i) => ({
    goalId: idOf('1c2d3e4f', i),
    projectId: idOf('0b1d6a52', i),
  }));

  it('locks 100 Goals of 100 Projects with one statement per kind, Projects first (AC-3)', async () => {
    const { references, calls } = setupReferences({
      goalById: { [goals[42]!.goalId]: { archived: true } },
    });

    const refusals = await references.lockForPlan(
      { goals: [...goals].reverse(), caller: CALLER },
      TX,
    );

    expect(calls.map((call) => call.method)).toEqual([
      'lockOfChildren',
      'repo.findManyForShare',
    ]);
    const projectIds = (calls[0]!.args[0] as { projectIds: string[] })
      .projectIds;
    expect([...projectIds].sort()).toEqual(goals.map((g) => g.projectId));
    expect([...(calls[1]!.args[0] as string[])].sort()).toEqual(
      goals.map((g) => g.goalId),
    );
    expect([...refusals]).toEqual([[goals[42]!.goalId, 'goal_archived']]);
  });
});

describe('GoalReferences.refsOf (US-06-26-api AC-3, AC-4)', () => {
  const ids = Array.from(
    { length: 100 },
    (_, i) => `1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a${String(i).padStart(4, '0')}`,
  );
  const UNKNOWN = ids[1]!;
  const FOREIGN = ids[2]!;
  const options: ReferencesOptions = {
    refsById: {
      [UNKNOWN]: null,
      [FOREIGN]: { workspaceId: 'ws-other', projectId: PROJECT_ID },
      [ids[0]!]: { workspaceId: CALLER.workspaceId, projectId: P2 },
    },
  };

  it('reads 100 Goals with one repository read, answers them in request order, no lock (AC-3)', async () => {
    const { references, log, calls } = setupReferences();
    const requested = [...ids].reverse();

    const refs = await references.refsOf(
      { goalIds: requested, caller: CALLER },
      TX,
    );

    expect(log).toEqual(['repo.findRefsByIds']);
    expect(calls[0]!.args).toEqual([requested]);
    expect(calls[0]!.tx).toBe(TX);
    expect(refs.map((ref) => ref.goalId)).toEqual(requested);
    expect(refs.every((ref) => ref.projectId === PROJECT_ID)).toBe(true);
  });

  it('answers the Project of each Goal (AC-3)', async () => {
    const { references } = setupReferences(options);

    const refs = await references.refsOf(
      { goalIds: [ids[0]!, ids[5]!], caller: CALLER },
      TX,
    );

    expect(refs).toEqual([
      { goalId: ids[0], projectId: P2 },
      { goalId: ids[5], projectId: PROJECT_ID },
    ]);
  });

  it('reads nothing for no Goal (AC-3)', async () => {
    const { references, log } = setupReferences();

    await expect(
      references.refsOf({ goalIds: [], caller: CALLER }, TX),
    ).resolves.toEqual([]);
    expect(log).toEqual([]);
  });

  it('answers 404 when the unknown Goal comes before the foreign one (AC-3, AC-4)', async () => {
    const { references } = setupReferences(options);

    await expect(
      references.refsOf(
        { goalIds: [ids[0]!, UNKNOWN, FOREIGN], caller: CALLER },
        TX,
      ),
    ).rejects.toBeInstanceOf(WorkspaceResourceNotFoundError);
  });

  it('answers 403 when the foreign Goal comes before the unknown one (AC-3, AC-4)', async () => {
    const { references } = setupReferences(options);

    await expect(
      references.refsOf(
        { goalIds: [ids[0]!, FOREIGN, UNKNOWN], caller: CALLER },
        TX,
      ),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
  });
});

describe('GoalReferences.eligibleForPlan (US-06-03-api AC-4)', () => {
  const ACTIVE = [
    { id: PROJECT_ID, name: 'Health', priority: 'P1' as const },
    { id: 'p-2', name: 'Work', priority: 'P3' as const },
  ];
  const ROWS = [
    { id: 'g-1', name: 'Run', priority: 'P1' as const, projectId: 'p-2' },
    {
      id: 'g-2',
      name: 'Sleep',
      priority: 'P2' as const,
      projectId: PROJECT_ID,
    },
  ];
  const AFTER = { priority: 'P1' as const, name: 'Aaa', id: 'g-0' };
  const eligible = (
    options: ReferencesOptions,
    after = null as typeof AFTER | null,
  ) => {
    const setup = setupReferences(options);
    return {
      ...setup,
      run: () =>
        setup.references.eligibleForPlan(
          { caller: CALLER, take: 6, after },
          TX,
        ),
    };
  };

  it('asks the caller Active Projects first, then the repository with their IDs, `after` and `take` (AC-4)', async () => {
    const { run, log, calls } = eligible(
      { activeProjects: ACTIVE, eligibleRows: ROWS },
      AFTER,
    );

    await run();

    expect(log).toEqual(['projects.activeOf', 'repo.eligibleIn']);
    expect(calls[0]!.args).toEqual([{ caller: CALLER }]);
    expect(calls[1]!.args).toEqual([
      {
        workspaceId: CALLER.workspaceId,
        projectIds: [PROJECT_ID, 'p-2'],
        after: AFTER,
        take: 6,
      },
    ]);
    expect(calls.map((call) => call.tx)).toEqual([TX, TX]);
  });

  it('attaches each Goal its Project with the Project priority, in the repository order (AC-4)', async () => {
    const { run } = eligible({ activeProjects: ACTIVE, eligibleRows: ROWS });

    await expect(run()).resolves.toEqual([
      {
        goalId: 'g-1',
        name: 'Run',
        priority: 'P1',
        project: { id: 'p-2', name: 'Work', priority: 'P3' },
      },
      {
        goalId: 'g-2',
        name: 'Sleep',
        priority: 'P2',
        project: { id: PROJECT_ID, name: 'Health', priority: 'P1' },
      },
    ]);
  });

  it('answers [] without a repository call when there is no Active Project (AC-4)', async () => {
    const { run, log } = eligible({ activeProjects: [], eligibleRows: ROWS });

    await expect(run()).resolves.toEqual([]);

    expect(log).toEqual(['projects.activeOf']);
  });
});

describe('GoalReferences.prioritiesOf (US-06-05-api AC-2)', () => {
  const G3 = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c24';
  const PRIORITY_ROWS = [
    { id: GOAL_ID, priority: 'P2' as const, projectId: PROJECT_ID },
    { id: G2, priority: 'P3' as const, projectId: P2 },
    { id: G3, priority: 'P1' as const, projectId: PROJECT_ID },
  ];
  const PROJECT_PRIORITIES = {
    [PROJECT_ID]: 'P1' as const,
    [P2]: 'P2' as const,
  };

  it('answers an empty map and reads nothing for no IDs (AC-2)', async () => {
    const { references, log } = setupReferences({});

    const result = await references.prioritiesOf(
      { goalIds: [], caller: CALLER },
      TX,
    );

    expect(result.size).toBe(0);
    expect(log).toEqual([]);
  });

  it('answers the Goal priority and the Project priority of each Goal (AC-2)', async () => {
    const { references } = setupReferences({
      priorityRows: PRIORITY_ROWS,
      projectPriorities: PROJECT_PRIORITIES,
    });

    const result = await references.prioritiesOf(
      { goalIds: [GOAL_ID, G2, G3], caller: CALLER },
      TX,
    );

    expect(result.get(GOAL_ID)).toEqual({
      goalPriority: 'P2',
      projectPriority: 'P1',
    });
    expect(result.get(G2)).toEqual({
      goalPriority: 'P3',
      projectPriority: 'P2',
    });
    expect(result.get(G3)).toEqual({
      goalPriority: 'P1',
      projectPriority: 'P1',
    });
    expect(result.size).toBe(3);
  });

  it('reads the Goals once, then asks ProjectReferences once for the distinct Projects, in the caller transaction (AC-2)', async () => {
    const { references, calls, log } = setupReferences({
      priorityRows: PRIORITY_ROWS,
      projectPriorities: PROJECT_PRIORITIES,
    });

    await references.prioritiesOf(
      { goalIds: [GOAL_ID, G2, G3], caller: CALLER },
      TX,
    );

    expect(log).toEqual(['repo.prioritiesOf', 'projects.prioritiesOf']);
    expect(calls[0]!.args).toEqual([[GOAL_ID, G2, G3], CALLER.workspaceId]);
    const projectRef = calls[1]!.args[0] as {
      projectIds: string[];
      caller: unknown;
    };
    expect([...projectRef.projectIds].sort()).toEqual([PROJECT_ID, P2].sort());
    expect(projectRef.caller).toEqual(CALLER);
    expect(calls.map((call) => call.tx)).toEqual([TX, TX]);
  });

  it('throws a plain Error naming a missing or foreign Goal: never 403 (AC-2)', async () => {
    const { references } = setupReferences({
      priorityRows: PRIORITY_ROWS.slice(0, 1),
      projectPriorities: PROJECT_PRIORITIES,
    });

    const error: unknown = await references
      .prioritiesOf({ goalIds: [GOAL_ID, G2], caller: CALLER }, TX)
      .then(
        () => null,
        (caught: unknown) => caught,
      );

    expect((error as Error).constructor).toBe(Error);
    expect((error as Error).message).toContain(G2);
  });

  it('takes no lock and reads no day, history or lifecycle state (AC-2)', async () => {
    const { references, log } = setupReferences({
      priorityRows: PRIORITY_ROWS.slice(0, 1),
      projectPriorities: PROJECT_PRIORITIES,
    });

    await references.prioritiesOf({ goalIds: [GOAL_ID], caller: CALLER }, TX);

    neverRead(log, [
      'findById',
      'findForShare',
      'lockOfChild',
      'dayBounds',
      'transitionsOf',
    ]);
  });
});

describe('GoalReferences.latestCompletionsOf (US-06-20-api AC-2, AC-5)', () => {
  it('answers an empty map and reads nothing for no IDs (AC-5)', async () => {
    const { references, log } = setupReferences();

    await expect(
      references.latestCompletionsOf({ goalIds: [], caller: CALLER }, TX),
    ).resolves.toEqual(new Map());

    expect(log).toEqual([]);
  });

  it('asks the repository with the caller Workspace in the caller transaction (AC-5)', async () => {
    const { references, calls } = setupReferences({ completions: {} });

    await references.latestCompletionsOf(
      { goalIds: [GOAL_ID, 'g-2'], caller: CALLER },
      TX,
    );

    expect(calls).toEqual([
      {
        method: 'repo.latestCompletionsOf',
        args: [[GOAL_ID, 'g-2'], CALLER.workspaceId],
        tx: TX,
      },
    ]);
  });

  it('answers the latest completion of each Goal that has one, and no entry for the others (AC-2)', async () => {
    const at = new Date('2026-03-18T10:00:00.000Z');
    const { references } = setupReferences({ completions: { [GOAL_ID]: at } });

    const read = await references.latestCompletionsOf(
      { goalIds: [GOAL_ID, 'g-2'], caller: CALLER },
      TX,
    );

    expect([...read]).toEqual([[GOAL_ID, at]]);
  });

  it('takes no lock and reads no Project, day or history (AC-2)', async () => {
    const { references, log } = setupReferences({ completions: {} });

    await references.latestCompletionsOf(
      { goalIds: [GOAL_ID], caller: CALLER },
      TX,
    );

    expect(log).toEqual(['repo.latestCompletionsOf']);
  });
});

describe('GoalReferences.unarchivedOfProject (US-06-21-api AC-1, AC-4, AC-5)', () => {
  const ask = (options: ReferencesOptions) => {
    const setup = setupReferences(options);
    return {
      ...setup,
      run: () =>
        setup.references.unarchivedOfProject(
          { projectId: PROJECT_ID, caller: CALLER },
          TX,
        ),
    };
  };

  it('reads the Project state first, then the repository with the caller Workspace (AC-1, AC-5)', async () => {
    const { run, log, calls } = ask({ unarchivedRows: [] });

    await run();

    expect(log).toEqual(['projects.stateOf', 'repo.unarchivedOfProject']);
    expect(calls[0]).toEqual({
      method: 'projects.stateOf',
      args: [{ projectId: PROJECT_ID, caller: CALLER }],
      tx: TX,
    });
    expect(calls[1]).toEqual({
      method: 'repo.unarchivedOfProject',
      args: [PROJECT_ID, CALLER.workspaceId],
      tx: TX,
    });
  });

  it('answers the Goals with their Completed flag as goalId and completed (AC-1)', async () => {
    const { run } = ask({
      unarchivedRows: [
        { id: GOAL_ID, completed: false },
        { id: 'g-2', completed: true },
      ],
    });

    await expect(run()).resolves.toEqual([
      { goalId: GOAL_ID, completed: false },
      { goalId: 'g-2', completed: true },
    ]);
  });

  it('answers [] for an archived Project without a repository call (AC-4)', async () => {
    const { run, log } = ask({
      projectArchived: true,
      unarchivedRows: [{ id: GOAL_ID, completed: false }],
    });

    await expect(run()).resolves.toEqual([]);

    expect(log).toEqual(['projects.stateOf']);
  });

  it.each([
    ['not_found', WorkspaceResourceNotFoundError],
    ['forbidden', WorkspaceAccessDeniedError],
  ] as const)(
    'lets the %s refusal of the Project through and reads no Goal (AC-5)',
    async (stateRefusal, error) => {
      const { run, log } = ask({ stateRefusal });

      await expect(run()).rejects.toBeInstanceOf(error);

      expect(log).toEqual(['projects.stateOf']);
    },
  );
});

describe('GoalReferences.priorityAndProgressOf (US-07-02-api AC-1, AC-5)', () => {
  const rows = [
    { id: GOAL_ID, priority: 'P1' as const, progress: 0 },
    { id: G2, priority: 'P3' as const, progress: 100 },
  ];

  it('answers priority and progress keyed by Goal for the caller Workspace, reading no Project (AC-1, AC-5)', async () => {
    const { references, calls, log } = setupReferences({
      priorityAndProgressRows: rows,
    });

    const answered = await references.priorityAndProgressOf(
      { goalIds: [G2, GOAL_ID], caller: CALLER },
      TX,
    );

    expect(Object.fromEntries(answered)).toEqual({
      [GOAL_ID]: { priority: 'P1', progress: 0 },
      [G2]: { priority: 'P3', progress: 100 },
    });
    expect(calls).toEqual([
      {
        method: 'repo.priorityAndProgressOf',
        args: [[G2, GOAL_ID], CALLER.workspaceId],
        tx: TX,
      },
    ]);
    expect(log).toEqual(['repo.priorityAndProgressOf']);
  });

  it('rejects with a plain Error naming the Goal that is not found (AC-5)', async () => {
    const { references } = setupReferences({
      priorityAndProgressRows: [rows[0]!],
    });

    const caught = await references
      .priorityAndProgressOf({ goalIds: [GOAL_ID, G2], caller: CALLER }, TX)
      .then(
        () => null,
        (reason: unknown) => reason,
      );

    expect((caught as Error).constructor).toBe(Error);
    expect((caught as Error).message).toContain(G2);
  });
});
