import {
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../test/support/identity-fakes.js';
import type { TransactionContext } from '../../common/unit-of-work.js';
import type { GoalArchiving } from '../../modules/goals/contracts/index.js';
import type {
  ProjectLifecycle,
  ProjectView,
} from '../../modules/projects/contracts/index.js';
import type { WorkspaceRepository } from '../../modules/workspaces/application/workspace-repository.js';
import { CallerWorkspace } from '../../modules/workspaces/contracts/index.js';
import { ArchiveProject } from './archive-project.js';

const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
const NOW = new Date('2026-03-05T10:00:00.000Z');
const project: ProjectView = {
  id: PROJECT_ID,
  name: 'Health',
  description: null,
  priority: 'P1',
  status: 'archived',
  version: 4,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
};

interface Call {
  name: string;
  at?: Date;
  args?: unknown[];
  tx: TransactionContext;
}

function setup(options: { changed: boolean; lifecycleFailure?: Error }) {
  const log: CallLog = [];
  const calls: Call[] = [];
  const workspaces = {
    findWorkspaceIdOf: (_userId: string, tx: TransactionContext) => {
      calls.push({ name: 'workspace', tx });
      return Promise.resolve('ws-1');
    },
  } as unknown as WorkspaceRepository;
  const lifecycle = {
    archive: (...args: unknown[]) => {
      log.push('project.archive');
      calls.push({
        name: 'project.archive',
        args,
        tx: args[1] as TransactionContext,
      });
      return options.lifecycleFailure
        ? Promise.reject(options.lifecycleFailure)
        : Promise.resolve({ project, changed: options.changed, at: NOW });
    },
  } as unknown as ProjectLifecycle;
  const goalArchiving = {
    archiveWithProject: (_ref: unknown, at: Date, tx: TransactionContext) => {
      log.push('goals.archiveWithProject');
      calls.push({ name: 'goals.archiveWithProject', at, tx });
      return Promise.resolve(['goal-1']);
    },
  } as unknown as GoalArchiving;
  const useCase = new ArchiveProject(
    new PassThroughUnitOfWork(log),
    new CallerWorkspace(workspaces),
    lifecycle,
    goalArchiving,
  );
  return { log, calls, useCase };
}

const command = { userId: 'user-1', projectId: PROJECT_ID };

describe('ArchiveProject workflow (AC-1, AC-2, AC-3)', () => {
  it('runs the Project half, then the Goal half, in one transaction and answers the Project (AC-1)', async () => {
    const { log, calls, useCase } = setup({ changed: true });

    await expect(useCase.execute(command)).resolves.toEqual(project);

    expect(log).toEqual([
      'uow.begin',
      'project.archive',
      'goals.archiveWithProject',
      'uow.commit',
    ]);
    expect(new Set(calls.map((call) => call.tx)).size).toBe(1);
  });

  it('passes the Project half only the reference and the transaction, and the Goal half the instant the Project half returned (AC-1)', async () => {
    const { calls, useCase } = setup({ changed: true });

    await useCase.execute(command);

    const projectCall = calls.find((call) => call.name === 'project.archive')!;
    expect(projectCall.args).toHaveLength(2);
    expect(projectCall.args![0]).toEqual({
      projectId: PROJECT_ID,
      caller: { userId: 'user-1', workspaceId: 'ws-1' },
    });
    expect(
      calls.find((call) => call.name === 'goals.archiveWithProject')!.at,
    ).toBe(NOW);
  });

  it('takes no Clock: the instant comes from the Project half (AC-3)', () => {
    expect(ArchiveProject.length).toBe(4);
  });

  it('runs no Goal statement and answers the current Project when the Project half changed nothing (AC-3)', async () => {
    const { log, useCase } = setup({ changed: false });

    await expect(useCase.execute(command)).resolves.toEqual(project);

    expect(log).toEqual(['uow.begin', 'project.archive', 'uow.commit']);
  });

  it('rethrows an error of the Project half unchanged and never reaches the Goals (AC-3)', async () => {
    const failure = new Error('project half failed');
    const { log, useCase } = setup({
      changed: true,
      lifecycleFailure: failure,
    });

    await expect(useCase.execute(command)).rejects.toBe(failure);

    expect(log).not.toContain('goals.archiveWithProject');
    expect(log).not.toContain('uow.commit');
  });
});
