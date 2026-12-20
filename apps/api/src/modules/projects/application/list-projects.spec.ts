import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { CallerWorkspace } from '../../workspaces/application/caller-workspace.js';
import type { WorkspaceRepository } from '../../workspaces/application/workspace-repository.js';
import type { ProjectStatusFilter } from '../domain/project-status-filter.js';
import { formatProjectCursor, type ProjectCursor } from './project-cursor.js';
import { ListProjects } from './list-projects.js';
import {
  ProjectRepository,
  type NewProject,
  type ProjectView,
} from './project-repository.js';

type ListQuery = Parameters<ProjectRepository['list']>[0];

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

  readonly queries: { query: ListQuery; tx: TransactionContext }[] = [];
  rows: ProjectView[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  create(project: NewProject): Promise<ProjectView> {
    void project;
    return Promise.reject(new Error('unused'));
  }

  list(query: ListQuery, tx: TransactionContext): Promise<ProjectView[]> {
    this.log.push('list');
    this.queries.push({ query, tx });
    return Promise.resolve(this.rows.slice(0, query.take));
  }

  findById(): Promise<{ workspaceId: string; project: ProjectView } | null> {
    return Promise.reject(new Error('unused'));
  }
}

const view = (n: number): ProjectView => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `Project ${n}`,
  description: null,
  priority: 'P1',
  status: 'active',
  version: 1,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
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
  const useCase = new ListProjects(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    projects,
  );
  return { log, lookups, projects, useCase };
}

const command = (
  overrides: Partial<{
    status: ProjectStatusFilter;
    limit: number;
    after: ProjectCursor | null;
  }> = {},
) => ({
  userId: 'user-1',
  status: 'active' as ProjectStatusFilter,
  limit: 2,
  after: null,
  ...overrides,
});

describe('ListProjects (AC-1, AC-2, AC-4, AC-5)', () => {
  it('passes the Workspace of the user, status, cursor and take = limit + 1 (AC-1, AC-2, AC-5)', async () => {
    const { projects, useCase } = setup('ws-9');
    const after = { priority: 'P2' as const, name: 'a', id: view(1).id };

    await useCase.execute(command({ status: 'archived', limit: 5, after }));

    expect(projects.queries.map((entry) => entry.query)).toEqual([
      { workspaceId: 'ws-9', status: 'archived', after, take: 6 },
    ]);
  });

  it('resolves the Workspace from the user id only (AC-4)', async () => {
    const { lookups, useCase } = setup();

    await useCase.execute(command());

    expect(lookups.map((lookup) => lookup.userId)).toEqual(['user-1']);
  });

  it('looks up and lists in one transaction, in that order (AC-1)', async () => {
    const { log, lookups, projects, useCase } = setup();

    await useCase.execute(command());

    expect(log).toEqual([
      'uow.begin',
      'findWorkspaceIdOf',
      'list',
      'uow.commit',
    ]);
    expect(projects.queries[0]!.tx).toBe(lookups[0]!.tx);
  });

  it('answers a null nextCursor when fewer than limit rows exist (AC-5)', async () => {
    const { projects, useCase } = setup();
    projects.rows = [view(1)];

    await expect(useCase.execute(command())).resolves.toEqual({
      items: [view(1)],
      nextCursor: null,
    });
  });

  it('answers a null nextCursor when exactly limit rows exist (AC-5)', async () => {
    const { projects, useCase } = setup();
    projects.rows = [view(1), view(2)];

    const page = await useCase.execute(command());

    expect(page).toEqual({ items: [view(1), view(2)], nextCursor: null });
  });

  it('drops the extra row and points the cursor at the last kept item when limit + 1 rows exist (AC-5)', async () => {
    const { projects, useCase } = setup();
    projects.rows = [view(1), view(2), view(3)];

    const page = await useCase.execute(command());

    expect(page.items).toEqual([view(1), view(2)]);
    expect(page.nextCursor).toBe(formatProjectCursor(view(2)));
  });

  it('answers an empty page for no rows (AC-4)', async () => {
    const { useCase } = setup();

    await expect(useCase.execute(command())).resolves.toEqual({
      items: [],
      nextCursor: null,
    });
  });
});
