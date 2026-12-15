import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  CallerWorkspace,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { RestoreProject } from './restore-project.js';
import { ProjectRepository, type ProjectView } from './project-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

const view = (overrides: Partial<ProjectView> = {}): ProjectView => ({
  id: PROJECT_ID,
  name: 'Health',
  description: null,
  priority: 'P1',
  status: 'active',
  version: 3,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
});

class FakeProjectRepository extends ProjectRepository {
  findPriorities() {
    return Promise.reject(new Error('unused'));
  }

  findActive() {
    return Promise.reject(new Error('unused'));
  }

  findSummaries(): Promise<{ id: string; name: string; archived: boolean }[]> {
    return Promise.reject(new Error('unused'));
  }

  findForShare(): Promise<{
    id: string;
    workspaceId: string;
    archived: boolean;
  } | null> {
    return Promise.reject(new Error('unused'));
  }

  readonly restores: { id: string; tx: TransactionContext }[] = [];
  readonly finds: { id: string; tx: TransactionContext }[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  founds: ({ workspaceId: string; project: ProjectView } | null)[] = [];
  restoreResult: ProjectView | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  create(): Promise<ProjectView> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<ProjectView[]> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  archive(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    const index = Math.min(this.finds.length, this.founds.length) - 1;
    return Promise.resolve(this.founds[index] ?? null);
  }

  restore(id: string, tx: TransactionContext) {
    this.log.push('restore');
    this.restores.push({ id, tx });
    return Promise.resolve(this.restoreResult);
  }
}

function setup(workspaceId = 'ws-1') {
  const log: CallLog = [];
  const lookups: { userId: string; tx: TransactionContext }[] = [];
  const workspaces = {
    findWorkspaceIdOf: (userId: string, tx: TransactionContext) => {
      log.push('findWorkspaceIdOf');
      lookups.push({ userId, tx });
      return Promise.resolve(workspaceId);
    },
  } as unknown as WorkspaceRepository;
  const projects = new FakeProjectRepository(log);
  const useCase = new RestoreProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
  );
  return { log, lookups, projects, useCase };
}

const command = { userId: 'user-1', projectId: PROJECT_ID };
const own = (overrides: Partial<ProjectView> = {}) => ({
  workspaceId: 'ws-1',
  project: view(overrides),
});

describe('RestoreProject (AC-2, AC-3, AC-5)', () => {
  it('returns the written view (AC-2)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own({ status: 'archived' })];
    projects.restoreResult = view({ status: 'active', version: 4 });

    await expect(useCase.execute(command)).resolves.toEqual(
      view({ status: 'active', version: 4 }),
    );
  });

  it('checks the Workspace, loads, writes and commits in one transaction, in that order (AC-2)', async () => {
    const { log, lookups, projects, useCase } = setup();
    projects.founds = [own({ status: 'archived' })];
    projects.restoreResult = view({ status: 'active', version: 4 });

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'restore',
      'uow.commit',
    ]);
    expect(projects.restores).toHaveLength(1);
    expect(projects.restores[0]!.id).toBe(PROJECT_ID);
    expect(projects.restores[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('returns the re-read view without throwing when nothing matched: already Active (AC-3)', async () => {
    const { log, projects, useCase } = setup();
    const current = view({ version: 5 });
    projects.founds = [own({ version: 5 })];
    projects.restoreResult = null;

    await expect(useCase.execute(command)).resolves.toEqual(current);
    expect(projects.restores).toHaveLength(1);
    expect(projects.finds).toHaveLength(2);
    expect(projects.finds[1]!.tx).toBe(projects.restores[0]!.tx);
    expect(log.at(-1)).toBe('uow.commit');
  });

  it('returns the re-read view, with no retry, when a concurrent Archive won the race (AC-3)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [
      own({ version: 5 }),
      own({ status: 'archived', version: 6 }),
    ];
    projects.restoreResult = null;

    await expect(useCase.execute(command)).resolves.toEqual(
      view({ status: 'archived', version: 6 }),
    );
    expect(projects.restores).toHaveLength(1);
  });

  it('rejects with WorkspaceResourceNotFoundError for an unknown ID and writes nothing (AC-5)', async () => {
    const { log, projects, useCase } = setup();

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    expect(projects.restores).toEqual([]);
    expect(log).not.toContain('uow.commit');
  });

  it("rejects with WorkspaceAccessDeniedError for another Workspace's Project and writes nothing (AC-5)", async () => {
    const { projects, useCase } = setup('ws-1');
    projects.founds = [{ workspaceId: 'ws-2', project: view() }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(projects.restores).toEqual([]);
  });
});
