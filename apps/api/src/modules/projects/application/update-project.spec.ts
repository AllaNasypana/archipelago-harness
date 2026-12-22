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
import {
  ProjectArchivedError,
  ProjectNameTakenError,
  ProjectStaleWriteError,
} from '../domain/errors.js';
import {
  ProjectRepository,
  type ProjectChange,
  type ProjectView,
} from './project-repository.js';
import { UpdateProject } from './update-project.js';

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

  findForUpdate(): Promise<{
    workspaceId: string;
    project: ProjectView;
  } | null> {
    return Promise.reject(new Error('unused'));
  }

  findManyForShare() {
    return Promise.reject(new Error('unused'));
  }

  findForShare(): Promise<{
    id: string;
    workspaceId: string;
    archived: boolean;
  } | null> {
    return Promise.reject(new Error('unused'));
  }

  archive(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  restore(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  readonly updates: { change: ProjectChange; tx: TransactionContext }[] = [];
  readonly finds: { id: string; tx: TransactionContext }[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  founds: ({ workspaceId: string; project: ProjectView } | null)[] = [];
  updateResult: ProjectView | null = null;
  updateFailure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  create(): Promise<ProjectView> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<ProjectView[]> {
    return Promise.reject(new Error('unused'));
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    const index = Math.min(this.finds.length, this.founds.length) - 1;
    return Promise.resolve(this.founds[index] ?? null);
  }

  update(change: ProjectChange, tx: TransactionContext) {
    this.log.push('update');
    this.updates.push({ change, tx });
    if (this.updateFailure) return Promise.reject(this.updateFailure);
    return Promise.resolve(this.updateResult);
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
  const useCase = new UpdateProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
  );
  return { log, lookups, projects, useCase };
}

const command = {
  userId: 'user-1',
  projectId: PROJECT_ID,
  name: 'Здоров’я',
  description: 'Notes',
  priority: 'P2' as const,
  version: 3,
};
const own = (overrides: Partial<ProjectView> = {}) => ({
  workspaceId: 'ws-1',
  project: view(overrides),
});

describe('UpdateProject (AC-1…AC-5)', () => {
  it('returns the updated view (AC-1)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own()];
    projects.updateResult = view({ name: 'Здоров’я', version: 4 });

    await expect(useCase.execute(command)).resolves.toEqual(
      view({ name: 'Здоров’я', version: 4 }),
    );
  });

  it('looks up the Workspace, loads the row, writes and commits in one transaction, in that order (AC-1)', async () => {
    const { log, lookups, projects, useCase } = setup();
    projects.founds = [own()];
    projects.updateResult = view({ version: 4 });

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'update',
      'uow.commit',
    ]);
    expect(lookups.map((lookup) => lookup.userId)).toEqual(['user-1']);
    expect(projects.updates[0]!.tx).toBe(lookups[0]!.tx);
    expect(projects.finds[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('writes the id, version, name, its key, description and priority (AC-1, AC-2)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own()];
    projects.updateResult = view({ version: 4 });

    await useCase.execute(command);

    expect(projects.updates[0]!.change).toEqual({
      id: PROJECT_ID,
      version: 3,
      name: 'Здоров’я',
      nameKey: "здоров'я",
      description: 'Notes',
      priority: 'P2',
    });
  });

  it('rejects with WorkspaceResourceNotFoundError for an unknown ID and writes nothing (AC-5)', async () => {
    const { log, projects, useCase } = setup();

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    expect(projects.updates).toEqual([]);
    expect(log).not.toContain('uow.commit');
  });

  it("rejects with WorkspaceAccessDeniedError for another Workspace's Project and writes nothing (AC-5)", async () => {
    const { projects, useCase } = setup('ws-1');
    projects.founds = [{ workspaceId: 'ws-2', project: view() }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(projects.updates).toEqual([]);
  });

  it('rejects with ProjectArchivedError when nothing matched and the row is Archived (AC-4)', async () => {
    const { log, projects, useCase } = setup();
    projects.founds = [own(), own({ status: 'archived' })];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      ProjectArchivedError,
    );
    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'update',
      'findById',
    ]);
    expect(projects.finds[1]!.tx).toBe(projects.updates[0]!.tx);
  });

  it('rejects with ProjectStaleWriteError when nothing matched and the row is Active (AC-3)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own(), own({ version: 7 })];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      ProjectStaleWriteError,
    );
  });

  it('propagates ProjectNameTakenError without a re-read (AC-2)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own()];
    projects.updateFailure = new ProjectNameTakenError();

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      ProjectNameTakenError,
    );
    expect(projects.finds).toHaveLength(1);
  });
});
