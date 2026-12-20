import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  CallerWorkspace,
  MembershipMissingError,
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { GetProject } from './get-project.js';
import { ProjectRepository, type ProjectView } from './project-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';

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

  update(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  readonly finds: { id: string; tx: TransactionContext }[] = [];
  found: { workspaceId: string; project: ProjectView } | null = null;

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
    return Promise.resolve(this.found);
  }
}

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

function setup(workspaceId: string | null = 'ws-1') {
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
  const useCase = new GetProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
  );
  return { log, lookups, projects, useCase };
}

const command = { userId: 'user-1', projectId: PROJECT_ID };

describe('GetProject (AC-1, AC-2, AC-3)', () => {
  it.each(['active', 'archived'] as const)(
    'returns the view of an own %s Project (AC-1)',
    async (status) => {
      const { projects, useCase } = setup('ws-1');
      projects.found = {
        workspaceId: 'ws-1',
        project: view({ status }),
      };

      await expect(useCase.execute(command)).resolves.toEqual(view({ status }));
    },
  );

  it('looks up the Workspace and loads the row in one transaction, in that order (AC-1)', async () => {
    const { log, lookups, projects, useCase } = setup('ws-1');
    projects.found = { workspaceId: 'ws-1', project: view() };

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'findById',
      'uow.commit',
    ]);
    expect(projects.finds[0]!.tx).toBe(lookups[0]!.tx);
    expect(projects.finds[0]!.id).toBe(PROJECT_ID);
  });

  it('resolves the Workspace from the user id only (AC-1)', async () => {
    const { lookups, projects, useCase } = setup('ws-1');
    projects.found = { workspaceId: 'ws-1', project: view() };

    await useCase.execute(command);

    expect(lookups.map((lookup) => lookup.userId)).toEqual(['user-1']);
  });

  it('rejects with WorkspaceResourceNotFoundError when no row exists (AC-2)', async () => {
    const { useCase } = setup('ws-1');

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceResourceNotFoundError,
    );
  });

  it('rejects with WorkspaceAccessDeniedError when another Workspace owns the row (AC-3)', async () => {
    const { projects, useCase } = setup('ws-1');
    projects.found = { workspaceId: 'ws-2', project: view() };

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      WorkspaceAccessDeniedError,
    );
  });

  it('rethrows MembershipMissingError without loading the row (AC-3)', async () => {
    const { projects, useCase } = setup(null);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(projects.finds).toEqual([]);
  });
});
