import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  CallerWorkspace,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { ArchiveProject } from './archive-project.js';
import { ProjectRepository, type ProjectView } from './project-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-03-05T10:00:00.000Z');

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

  readonly archives: {
    id: string;
    archivedAt: Date;
    tx: TransactionContext;
  }[] = [];
  readonly finds: { id: string; tx: TransactionContext }[] = [];
  /** Answers of consecutive `findById` calls; the last one repeats. */
  founds: ({ workspaceId: string; project: ProjectView } | null)[] = [];
  archiveResult: ProjectView | null = null;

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

  restore(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.finds.push({ id, tx });
    const index = Math.min(this.finds.length, this.founds.length) - 1;
    return Promise.resolve(this.founds[index] ?? null);
  }

  archive(id: string, archivedAt: Date, tx: TransactionContext) {
    this.log.push('archive');
    this.archives.push({ id, archivedAt, tx });
    return Promise.resolve(this.archiveResult);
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
  const useCase = new ArchiveProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
    new FakeClock(NOW),
  );
  return { log, lookups, projects, useCase };
}

const command = { userId: 'user-1', projectId: PROJECT_ID };
const own = (overrides: Partial<ProjectView> = {}) => ({
  workspaceId: 'ws-1',
  project: view(overrides),
});

describe('ArchiveProject (AC-1, AC-3, AC-5)', () => {
  it('returns the written view (AC-1)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own()];
    projects.archiveResult = view({ status: 'archived', version: 4 });

    await expect(useCase.execute(command)).resolves.toEqual(
      view({ status: 'archived', version: 4 }),
    );
  });

  it('checks the Workspace, loads, writes with the Clock instant and commits in one transaction, in that order (AC-1)', async () => {
    const { log, lookups, projects, useCase } = setup();
    projects.founds = [own()];
    projects.archiveResult = view({ status: 'archived', version: 4 });

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'archive',
      'uow.commit',
    ]);
    expect(projects.archives).toHaveLength(1);
    expect(projects.archives[0]).toMatchObject({
      id: PROJECT_ID,
      archivedAt: NOW,
    });
    expect(projects.archives[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('returns the re-read view without throwing when nothing matched: already Archived (AC-3)', async () => {
    const { log, projects, useCase } = setup();
    const archived = view({ status: 'archived', version: 5 });
    projects.founds = [own({ status: 'archived', version: 5 })];
    projects.archiveResult = null;

    await expect(useCase.execute(command)).resolves.toEqual(archived);
    expect(projects.archives).toHaveLength(1);
    expect(projects.finds).toHaveLength(2);
    expect(projects.finds[1]!.tx).toBe(projects.archives[0]!.tx);
    expect(log.at(-1)).toBe('uow.commit');
  });

  it('returns the re-read view, with no retry, when a concurrent Restore won the race (AC-3)', async () => {
    const { projects, useCase } = setup();
    projects.founds = [own({ status: 'archived' }), own({ version: 6 })];
    projects.archiveResult = null;

    await expect(useCase.execute(command)).resolves.toEqual(
      view({ version: 6 }),
    );
    expect(projects.archives).toHaveLength(1);
  });

  it('rejects with WorkspaceResourceNotFoundError for an unknown ID and writes nothing (AC-5)', async () => {
    const { log, projects, useCase } = setup();

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
    expect(projects.archives).toEqual([]);
    expect(log).not.toContain('uow.commit');
  });

  it("rejects with WorkspaceAccessDeniedError for another Workspace's Project and writes nothing (AC-5)", async () => {
    const { projects, useCase } = setup('ws-1');
    projects.founds = [{ workspaceId: 'ws-2', project: view() }];

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
    expect(projects.archives).toEqual([]);
  });
});
