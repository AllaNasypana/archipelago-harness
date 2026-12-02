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
  readonly shared: { id: string; tx: TransactionContext }[] = [];
  failure: Error | null = null;
  row: Row = null;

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

  findById(): Promise<{ workspaceId: string; project: ProjectView } | null> {
    return Promise.reject(new Error('unused'));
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
