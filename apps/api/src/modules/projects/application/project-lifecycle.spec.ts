import { Clock } from '../../../common/clock.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../workspaces/contracts/index.js';
import { ProjectLifecycle } from './project-lifecycle.js';
import { ProjectRepository, type ProjectView } from './project-repository.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const AT = new Date('2026-03-05T10:00:00.000Z');
const TX: TransactionContext = { kind: 'transaction' };
const caller = { userId: 'user-1', workspaceId: 'ws-1' };
const ref = { projectId: PROJECT_ID, caller };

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

type Found = { workspaceId: string; project: ProjectView } | null;
const own = (overrides: Partial<ProjectView> = {}): Found => ({
  workspaceId: 'ws-1',
  project: view(overrides),
});

/** Port calls and clock reads share one log, so their order is observable. */
const calls: string[] = [];

class RecordingClock extends Clock {
  now(): Date {
    calls.push('clock.now');
    return AT;
  }
}

class FakeProjectRepository extends ProjectRepository {
  readonly writes: {
    kind: 'archive' | 'restore';
    at?: Date;
    tx: TransactionContext;
  }[] = [];
  readonly locks: { id: string; tx: TransactionContext }[] = [];
  readonly finds: { id: string; tx: TransactionContext }[] = [];
  /** What the row lock read answers (`findForUpdate`). */
  locked: Found = null;
  /** What the re-read after a write that matched no row answers (`findById`). */
  reread: Found = null;
  /** What the guarded write answers; `null` means no row matched. */
  written: ProjectView | null = null;

  findPriorities() {
    return Promise.reject(new Error('unused'));
  }

  findActive() {
    return Promise.reject(new Error('unused'));
  }

  findSummaries(): Promise<{ id: string; name: string; archived: boolean }[]> {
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

  create(): Promise<ProjectView> {
    return Promise.reject(new Error('unused'));
  }

  list(): Promise<ProjectView[]> {
    return Promise.reject(new Error('unused'));
  }

  update(): Promise<ProjectView | null> {
    return Promise.reject(new Error('unused'));
  }

  findForUpdate(id: string, tx: TransactionContext) {
    calls.push('findForUpdate');
    this.locks.push({ id, tx });
    return Promise.resolve(this.locked);
  }

  findById(id: string, tx: TransactionContext) {
    calls.push('findById');
    this.finds.push({ id, tx });
    return Promise.resolve(this.reread);
  }

  archive(id: string, at: Date, tx: TransactionContext) {
    calls.push('archive');
    this.writes.push({ kind: 'archive', at, tx });
    return Promise.resolve(this.written);
  }

  restore(id: string, tx: TransactionContext) {
    calls.push('restore');
    this.writes.push({ kind: 'restore', tx });
    return Promise.resolve(this.written);
  }
}

function setup() {
  calls.length = 0;
  const projects = new FakeProjectRepository();
  return {
    projects,
    lifecycle: new ProjectLifecycle(projects, new RecordingClock()),
  };
}

describe.each(['archive', 'restore'] as const)(
  'ProjectLifecycle.%s (AC-1, AC-2, AC-3)',
  (kind) => {
    const from = kind === 'archive' ? 'active' : 'archived';
    const to = kind === 'archive' ? 'archived' : 'active';
    const other = kind === 'archive' ? 'restore' : 'archive';

    it('locks the row, then reads the clock once, then writes with that instant and answers the view, changed true and at (AC-3)', async () => {
      const { projects, lifecycle } = setup();
      projects.locked = own({ status: from });
      projects.written = view({ status: to, version: 4 });

      await expect(lifecycle[kind](ref, TX)).resolves.toEqual({
        project: view({ status: to, version: 4 }),
        changed: true,
        at: AT,
      });

      expect(calls).toEqual(['findForUpdate', 'clock.now', kind]);
      expect(projects.locks).toEqual([{ id: PROJECT_ID, tx: TX }]);
      expect(projects.writes).toEqual([
        kind === 'archive' ? { kind, at: AT, tx: TX } : { kind, tx: TX },
      ]);
    });

    it('re-reads in the transaction and answers changed false when the write matched no row: target already held (AC-3)', async () => {
      const { projects, lifecycle } = setup();
      projects.locked = own({ status: to, version: 5 });
      projects.reread = own({ status: to, version: 5 });

      await expect(lifecycle[kind](ref, TX)).resolves.toMatchObject({
        project: view({ status: to, version: 5 }),
        changed: false,
      });

      expect(calls).toEqual(['findForUpdate', 'clock.now', kind, 'findById']);
      expect(projects.finds).toEqual([{ id: PROJECT_ID, tx: TX }]);
    });

    it(
      'answers the re-read view with changed false and no retry when a concurrent ' +
        other +
        ' won (AC-3)',
      async () => {
        const { projects, lifecycle } = setup();
        projects.locked = own({ status: from });
        projects.reread = own({ status: to, version: 6 });

        await expect(lifecycle[kind](ref, TX)).resolves.toMatchObject({
          project: view({ status: to, version: 6 }),
          changed: false,
        });
        expect(projects.writes).toHaveLength(1);
      },
    );

    it('rejects an unknown ID with WorkspaceResourceNotFoundError before any clock read or write (AC-3)', async () => {
      const { projects, lifecycle } = setup();

      await expect(lifecycle[kind](ref, TX)).rejects.toBeInstanceOf(
        WorkspaceResourceNotFoundError,
      );
      expect(calls).toEqual(['findForUpdate']);
      expect(projects.writes).toEqual([]);
    });

    it("rejects another Workspace's Project with WorkspaceAccessDeniedError before any clock read or write (AC-3)", async () => {
      const { projects, lifecycle } = setup();
      projects.locked = { workspaceId: 'ws-2', project: view() };

      await expect(lifecycle[kind](ref, TX)).rejects.toBeInstanceOf(
        WorkspaceAccessDeniedError,
      );
      expect(calls).toEqual(['findForUpdate']);
      expect(projects.writes).toEqual([]);
    });
  },
);
