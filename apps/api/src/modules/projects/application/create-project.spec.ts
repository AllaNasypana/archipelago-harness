import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { nameKey } from '../../../common/name.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  CallerWorkspace,
  MembershipMissingError,
} from '../../workspaces/application/caller-workspace.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import { ProjectNameTakenError } from '../domain/errors.js';
import { CreateProject } from './create-project.js';
import {
  ProjectRepository,
  type NewProject,
  type ProjectView,
} from './project-repository.js';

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

  readonly created: { project: NewProject; tx: TransactionContext }[] = [];
  failure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  create(project: NewProject, tx: TransactionContext): Promise<ProjectView> {
    this.log.push('create');
    this.created.push({ project, tx });
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve({
      id: 'project-1',
      name: project.name,
      description: project.description,
      priority: project.priority,
      status: 'active',
      version: 1,
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    });
  }

  list(): Promise<ProjectView[]> {
    return Promise.resolve([]);
  }

  findById(): Promise<{ workspaceId: string; project: ProjectView } | null> {
    return Promise.reject(new Error('unused'));
  }
}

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
  const useCase = new CreateProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
  );
  return { log, lookups, projects, useCase };
}

const command = {
  userId: 'user-1',
  name: 'Здоров’я',
  description: 'Notes',
  priority: 'P2' as const,
};

describe('CreateProject (AC-1, AC-4)', () => {
  it("creates the Project in the caller's Workspace with the name key (AC-1)", async () => {
    const { projects, useCase } = setup('ws-9');

    const view = await useCase.execute(command);

    expect(projects.created.map((entry) => entry.project)).toEqual([
      {
        workspaceId: 'ws-9',
        name: 'Здоров’я',
        nameKey: nameKey('Здоров’я'),
        description: 'Notes',
        priority: 'P2',
      },
    ]);
    expect(view).toMatchObject({
      id: 'project-1',
      name: 'Здоров’я',
      status: 'active',
      version: 1,
    });
  });

  it('resolves the Workspace from the user id, never from the command (AC-1)', async () => {
    const { lookups, useCase } = setup();

    await useCase.execute(command);

    expect(lookups.map((lookup) => lookup.userId)).toEqual(['user-1']);
  });

  it('looks up and inserts in one transaction, in that order, with no pre-check (AC-1, AC-4)', async () => {
    const { log, lookups, projects, useCase } = setup();

    await useCase.execute(command);

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'create',
      'uow.commit',
    ]);
    expect(projects.created[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('stores a null Description as null (AC-1)', async () => {
    const { projects, useCase } = setup();

    await useCase.execute({ ...command, description: null });

    expect(projects.created[0]!.project.description).toBeNull();
  });

  it('rethrows ProjectNameTakenError unchanged (AC-4)', async () => {
    const { projects, useCase } = setup();
    const failure = new ProjectNameTakenError();
    projects.failure = failure;

    await expect(useCase.execute(command)).rejects.toBe(failure);
  });

  it('rethrows MembershipMissingError and inserts nothing (AC-1, R8)', async () => {
    const { projects, useCase } = setup(null);

    await expect(useCase.execute(command)).rejects.toBeInstanceOf(
      MembershipMissingError,
    );
    expect(projects.created).toEqual([]);
  });
});
