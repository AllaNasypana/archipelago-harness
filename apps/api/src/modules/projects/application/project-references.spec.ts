import type { Priority } from '../../../common/priority.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { ProjectReferences } from './project-references.js';
import { ProjectRepository, type ProjectView } from './project-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const caller = { userId: 'user-1', workspaceId: 'ws-1' };
const tx: TransactionContext = { kind: 'transaction' };

type Row = { id: string; workspaceId: string; archived: boolean } | null;

class FakeProjectRepository extends ProjectRepository {
  readonly summaryReads: {
    ids: string[];
    workspaceId: string;
    tx: TransactionContext;
  }[] = [];
  summaries: { id: string; name: string; archived: boolean }[] = [];

  findSummaries(
    ids: string[],
    workspaceId: string,
    context: TransactionContext,
  ) {
    this.summaryReads.push({ ids, workspaceId, tx: context });
    return Promise.resolve(this.summaries);
  }

  readonly priorityReads: {
    ids: string[];
    workspaceId: string;
    tx: TransactionContext;
  }[] = [];
  priorities: { id: string; priority: Priority }[] = [];

  findPriorities(
    ids: string[],
    workspaceId: string,
    context: TransactionContext,
  ) {
    this.priorityReads.push({ ids, workspaceId, tx: context });
    return Promise.resolve(this.priorities);
  }

  readonly activeReads: { workspaceId: string; tx: TransactionContext }[] = [];
  active: { id: string; name: string; priority: Priority }[] = [];

  findActive(workspaceId: string, context: TransactionContext) {
    this.activeReads.push({ workspaceId, tx: context });
    return Promise.resolve(this.active);
  }

  readonly manyShared: { ids: string[]; tx: TransactionContext }[] = [];
  manyRows: { id: string; workspaceId: string; archived: boolean }[] = [];

  findManyForShare(ids: string[], context: TransactionContext) {
    this.manyShared.push({ ids, tx: context });
    return Promise.resolve(this.manyRows);
  }

  readonly shared: { id: string; tx: TransactionContext }[] = [];
  failure: Error | null = null;
  row: Row = null;

  findForUpdate(): Promise<{
    workspaceId: string;
    project: ProjectView;
  } | null> {
    return Promise.reject(new Error('unused'));
  }

  findForShare(id: string, context: TransactionContext): Promise<Row> {
    this.shared.push({ id, tx: context });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve(this.row);
  }

  create(): Promise<ProjectView> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<ProjectView[]> {
    return Promise.reject(new Error('unused'));
  }

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  found: { workspaceId: string; project: ProjectView } | null = null;

  findById(id: string, context: TransactionContext) {
    this.finds.push({ id, tx: context });
    return Promise.resolve(this.found);
  }

  update(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  archive(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  restore(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }
}

function setup(row: Row) {
  const projects = new FakeProjectRepository();
  projects.row = row;
  return { projects, references: new ProjectReferences(projects) };
}

const lock = (references: ProjectReferences) =>
  references.lockForNewChild({ projectId: PROJECT_ID, caller }, tx);

describe('ProjectReferences.lockForNewChild (AC-5, D-03-14)', () => {
  it.each([
    [false, 'an Active'],
    [true, 'an Archived'],
  ])(
    'answers archived %s for %s Project of the caller Workspace',
    async (archived) => {
      const { references } = setup({
        id: PROJECT_ID,
        workspaceId: 'ws-1',
        archived,
      });

      await expect(lock(references)).resolves.toEqual({ archived });
    },
  );

  it('reads the row by ID in the caller transaction', async () => {
    const { projects, references } = setup({
      id: PROJECT_ID,
      workspaceId: 'ws-1',
      archived: false,
    });

    await lock(references);

    expect(projects.shared).toEqual([{ id: PROJECT_ID, tx }]);
    expect(projects.shared[0]!.tx).toBe(tx);
  });

  it('throws WorkspaceResourceNotFoundError for a missing Project', async () => {
    const { references } = setup(null);

    const error: unknown = await lock(references).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as WorkspaceResourceNotFoundError).resourceType).toBe(
      'project',
    );
  });

  it.each([true, false])(
    "throws WorkspaceAccessDeniedError for another Workspace's Project (archived %s)",
    async (archived) => {
      const { references } = setup({
        id: PROJECT_ID,
        workspaceId: 'ws-other',
        archived,
      });

      await expect(lock(references)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
    },
  );

  it('rethrows a repository failure unchanged', async () => {
    const { projects, references } = setup(null);
    const failure = new Error('db down');
    projects.failure = failure;

    await expect(lock(references)).rejects.toBe(failure);
  });
});

describe('ProjectReferences.summaryOf (US-03-02-api AC-1, AC-3)', () => {
  type Found = { workspaceId: string; project: ProjectView } | null;

  const project = (status: 'active' | 'archived'): ProjectView => ({
    id: PROJECT_ID,
    name: 'Health',
    description: null,
    priority: 'P1',
    status,
    version: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  });

  function summarySetup(found: Found) {
    const projects = new FakeProjectRepository();
    projects.found = found;
    return { projects, references: new ProjectReferences(projects) };
  }

  const summary = (references: ProjectReferences) =>
    references.summaryOf({ projectId: PROJECT_ID, caller }, tx);

  it.each([
    ['active', false],
    ['archived', true],
  ] as const)(
    'answers id, stored name and archived for an %s Project (AC-1, AC-3)',
    async (status, archived) => {
      const { references } = summarySetup({
        workspaceId: 'ws-1',
        project: project(status),
      });

      await expect(summary(references)).resolves.toEqual({
        id: PROJECT_ID,
        name: 'Health',
        archived,
      });
    },
  );

  it('reads by ID in the caller transaction and never takes the share lock (AC-1)', async () => {
    const { projects, references } = summarySetup({
      workspaceId: 'ws-1',
      project: project('active'),
    });

    await summary(references);

    expect(projects.finds).toEqual([{ id: PROJECT_ID, tx }]);
    expect(projects.finds[0]!.tx).toBe(tx);
    expect(projects.shared).toEqual([]);
  });

  it('throws a plain Error, not a caller error, for a missing Project (invariant breach)', async () => {
    const { references } = summarySetup(null);

    const error: unknown = await summary(references).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(error).not.toBeInstanceOf(WorkspaceAccessDeniedError);
    expect((error as Error).message).not.toBe('not implemented');
  });

  it("throws WorkspaceAccessDeniedError for another Workspace's Project", async () => {
    const { references } = summarySetup({
      workspaceId: 'ws-other',
      project: project('active'),
    });

    await expect(summary(references)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
  });
});

describe('ProjectReferences.summariesOf (US-03-04-api AC-4)', () => {
  const OTHER_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c22';
  const rows = [
    { id: PROJECT_ID, name: 'Health', archived: false },
    { id: OTHER_ID, name: 'Career', archived: true },
  ];

  function batchSetup(found = rows) {
    const projects = new FakeProjectRepository();
    projects.summaries = found;
    return { projects, references: new ProjectReferences(projects) };
  }

  const summaries = (references: ProjectReferences, projectIds: string[]) =>
    references.summariesOf({ projectIds, caller }, tx);

  it('answers an empty map and reads nothing for no IDs (AC-4)', async () => {
    const { projects, references } = batchSetup();

    const result = await summaries(references, []);

    expect(result.size).toBe(0);
    expect(projects.summaryReads).toEqual([]);
  });

  it('reads all IDs in ONE call with the caller Workspace and transaction (AC-4)', async () => {
    const { projects, references } = batchSetup();

    await summaries(references, [PROJECT_ID, OTHER_ID]);

    expect(projects.summaryReads).toHaveLength(1);
    expect(projects.summaryReads[0]).toEqual({
      ids: [PROJECT_ID, OTHER_ID],
      workspaceId: 'ws-1',
      tx,
    });
    expect(projects.summaryReads[0]!.tx).toBe(tx);
  });

  it('answers id, stored name and archived keyed by Project ID (AC-4)', async () => {
    const { references } = batchSetup();

    const result = await summaries(references, [PROJECT_ID, OTHER_ID]);

    expect(result.get(PROJECT_ID)).toEqual(rows[0]);
    expect(result.get(OTHER_ID)).toEqual(rows[1]);
    expect(result.size).toBe(2);
  });

  it('throws a plain Error, not a caller error, when a requested ID has no row (missing or foreign, A1)', async () => {
    const { references } = batchSetup([rows[0]!]);

    const error: unknown = await summaries(references, [
      PROJECT_ID,
      OTHER_ID,
    ]).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(error).not.toBeInstanceOf(WorkspaceAccessDeniedError);
    expect((error as Error).message).not.toBe('not implemented');
  });
});

describe('ProjectReferences.lockOfChild (US-03-06-api AC-4, AC-5, D-03-14)', () => {
  const lockOf = (references: ProjectReferences) =>
    references.lockOfChild({ projectId: PROJECT_ID, caller }, tx);

  it.each([
    [false, 'an Active'],
    [true, 'an Archived'],
  ])(
    'answers archived %s for %s Project of the caller Workspace and reads it FOR SHARE in the caller transaction',
    async (archived) => {
      const { projects, references } = setup({
        id: PROJECT_ID,
        workspaceId: 'ws-1',
        archived,
      });

      await expect(lockOf(references)).resolves.toEqual({ archived });
      expect(projects.shared).toEqual([{ id: PROJECT_ID, tx }]);
      expect(projects.shared[0]!.tx).toBe(tx);
    },
  );

  it('throws a plain Error, not a caller error, for a missing Project (invariant breach, 500)', async () => {
    const { references } = setup(null);

    const error: unknown = await lockOf(references).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(error).not.toBeInstanceOf(WorkspaceAccessDeniedError);
    expect((error as Error).message).not.toBe('not implemented');
  });

  it.each([true, false])(
    "throws WorkspaceAccessDeniedError for another Workspace's Project (archived %s)",
    async (archived) => {
      const { references } = setup({
        id: PROJECT_ID,
        workspaceId: 'ws-other',
        archived,
      });

      await expect(lockOf(references)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
    },
  );

  it('rethrows a repository failure unchanged', async () => {
    const { projects, references } = setup(null);
    const failure = new Error('db down');
    projects.failure = failure;

    await expect(lockOf(references)).rejects.toBe(failure);
  });
});

describe('ProjectReferences.activeOf (US-06-03-api AC-4, AC-5)', () => {
  const rows = [
    { id: 'p-1', name: 'Health', priority: 'P1' as const },
    { id: 'p-2', name: 'Здоров’я', priority: 'P3' as const },
  ];

  it("reads the caller's Workspace in the given transaction and answers { id, name, priority } (AC-4, AC-5)", async () => {
    const { projects, references } = setup(null);
    projects.active = rows;

    const result = await references.activeOf({ caller }, tx);

    expect(projects.activeReads).toEqual([
      { workspaceId: caller.workspaceId, tx },
    ]);
    expect(result).toEqual(rows);
  });

  it('answers [] for a Workspace without an Active Project (AC-4)', async () => {
    const { references } = setup(null);

    await expect(references.activeOf({ caller }, tx)).resolves.toEqual([]);
  });

  it('takes no lock (AC-4)', async () => {
    const { projects, references } = setup(null);

    await references.activeOf({ caller }, tx);

    expect(projects.shared).toEqual([]);
  });
});

describe('ProjectReferences.prioritiesOf (US-06-05-api AC-2)', () => {
  const OTHER_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c22';
  const rows: { id: string; priority: Priority }[] = [
    { id: PROJECT_ID, priority: 'P1' },
    { id: OTHER_ID, priority: 'P3' },
  ];

  function prioritySetup(found = rows) {
    const projects = new FakeProjectRepository();
    projects.priorities = found;
    return { projects, references: new ProjectReferences(projects) };
  }

  const prioritiesOf = (references: ProjectReferences, projectIds: string[]) =>
    references.prioritiesOf({ projectIds, caller }, tx);

  it('answers an empty map and reads nothing for no IDs (AC-2)', async () => {
    const { projects, references } = prioritySetup();

    const result = await prioritiesOf(references, []);

    expect(result.size).toBe(0);
    expect(projects.priorityReads).toEqual([]);
  });

  it('reads all IDs in one call with the caller Workspace and transaction and keys the priorities by Project ID (AC-2)', async () => {
    const { projects, references } = prioritySetup();

    const result = await prioritiesOf(references, [PROJECT_ID, OTHER_ID]);

    expect(projects.priorityReads).toHaveLength(1);
    expect(projects.priorityReads[0]).toEqual({
      ids: [PROJECT_ID, OTHER_ID],
      workspaceId: 'ws-1',
      tx,
    });
    expect(projects.priorityReads[0]!.tx).toBe(tx);
    expect(result.get(PROJECT_ID)).toBe('P1');
    expect(result.get(OTHER_ID)).toBe('P3');
    expect(result.size).toBe(2);
  });

  it('takes no lock and reads no row by ID (AC-2)', async () => {
    const { projects, references } = prioritySetup();

    await prioritiesOf(references, [PROJECT_ID]);

    expect(projects.shared).toEqual([]);
    expect(projects.finds).toEqual([]);
  });

  it('throws a plain Error naming the Project when a requested ID has no row (AC-2)', async () => {
    const { references } = prioritySetup([rows[0]!]);

    const error: unknown = await prioritiesOf(references, [
      PROJECT_ID,
      OTHER_ID,
    ]).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect(error).not.toBeInstanceOf(WorkspaceAccessDeniedError);
    expect((error as Error).message).toContain(OTHER_ID);
  });
});

describe('ProjectReferences.stateOf (US-06-21-api AC-1, AC-4, AC-5)', () => {
  type Found = { workspaceId: string; project: ProjectView } | null;

  const project = (status: 'active' | 'archived'): ProjectView => ({
    id: PROJECT_ID,
    name: 'Health',
    description: null,
    priority: 'P1',
    status,
    version: 1,
    createdAt: new Date('2026-01-01T00:00:00.000Z'),
  });

  function stateSetup(found: Found) {
    const projects = new FakeProjectRepository();
    projects.found = found;
    return { projects, references: new ProjectReferences(projects) };
  }

  const state = (references: ProjectReferences) =>
    references.stateOf({ projectId: PROJECT_ID, caller }, tx);

  it.each([
    ['active', false],
    ['archived', true],
  ] as const)(
    'answers only archived for an %s Project (AC-1, AC-4)',
    async (status, archived) => {
      const { references } = stateSetup({
        workspaceId: 'ws-1',
        project: project(status),
      });

      await expect(state(references)).resolves.toEqual({ archived });
    },
  );

  it('reads by ID in the caller transaction and never takes the share lock (AC-5)', async () => {
    const { projects, references } = stateSetup({
      workspaceId: 'ws-1',
      project: project('active'),
    });

    await state(references);

    expect(projects.finds).toEqual([{ id: PROJECT_ID, tx }]);
    expect(projects.shared).toEqual([]);
  });

  it('throws WorkspaceResourceNotFoundError for an unknown Project (AC-5)', async () => {
    const { references } = stateSetup(null);

    await expect(state(references)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
  });

  it("throws WorkspaceAccessDeniedError for another Workspace's Project (AC-5)", async () => {
    const { references } = stateSetup({
      workspaceId: 'ws-other',
      project: project('active'),
    });

    await expect(state(references)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
  });
});

describe('ProjectReferences.lockOfChildren (US-06-26-api AC-3)', () => {
  const ids = Array.from(
    { length: 100 },
    (_, i) => `p${String(i).padStart(3, '0')}`,
  );
  const rowsOf = (list: string[], archived = false) =>
    list.map((id) => ({ id, workspaceId: 'ws-1', archived }));

  it('locks 100 Projects with one repository call and answers each archive state (AC-3)', async () => {
    const { projects, references } = setup(null);
    projects.manyRows = rowsOf(ids).map((row, i) => ({
      ...row,
      archived: i === 7,
    }));

    const states = await references.lockOfChildren(
      { projectIds: ids, caller },
      tx,
    );

    expect(projects.manyShared).toEqual([{ ids, tx }]);
    expect(states.size).toBe(100);
    expect(states.get(ids[7]!)).toEqual({ archived: true });
    expect(states.get(ids[8]!)).toEqual({ archived: false });
  });

  it('reads nothing for no Project (AC-3)', async () => {
    const { projects, references } = setup(null);

    const states = await references.lockOfChildren(
      { projectIds: [], caller },
      tx,
    );

    expect(states.size).toBe(0);
    expect(projects.manyShared).toEqual([]);
  });

  it('throws a plain Error for a missing Project (AC-3)', async () => {
    const { projects, references } = setup(null);
    projects.manyRows = rowsOf([ids[0]!]);

    const error: unknown = await references
      .lockOfChildren({ projectIds: [ids[0]!, ids[1]!], caller }, tx)
      .catch((e: unknown) => e);

    expect(error).toBeInstanceOf(Error);
    expect(error).not.toBeInstanceOf(WorkspaceResourceNotFoundError);
    expect((error as Error).message).toBe(`Project ${ids[1]!} is missing`);
  });

  it("throws WorkspaceAccessDeniedError for another Workspace's Project (AC-3)", async () => {
    const { projects, references } = setup(null);
    projects.manyRows = [
      { id: ids[0]!, workspaceId: 'ws-other', archived: false },
    ];

    await expect(
      references.lockOfChildren({ projectIds: [ids[0]!], caller }, tx),
    ).rejects.toBeInstanceOf(WorkspaceAccessDeniedError);
  });
});
