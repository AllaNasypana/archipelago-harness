import type { Priority } from '../../src/common/priority.js';
import type { TransactionContext } from '../../src/common/unit-of-work.js';
import {
  GoalReferences,
  type Caller,
} from '../../src/modules/goals/application/goal-references.js';
import {
  GoalRepository,
  type GoalLockView,
  type GoalView,
} from '../../src/modules/goals/application/goal-repository.js';
import type { Transition } from '../../src/modules/goals/domain/goal-activity.js';
import type { ProjectReferences } from '../../src/modules/projects/contracts/index.js';
import type { WeekCalendar } from '../../src/modules/weeks/contracts/index.js';
import {
  WorkspaceAccessDeniedError,
  WorkspaceResourceNotFoundError,
} from '../../src/modules/workspaces/contracts/index.js';

export const GOAL_ID = '1c2d3e4f-8a6f-4c52-9b1a-2f7f2d0a1c22';
export const PROJECT_ID = '0b1d6a52-8a6f-4c52-9b1a-2f7f2d0a1c11';
export const CALLER: Caller = { userId: 'user-1', workspaceId: 'ws-1' };
export const TX: TransactionContext = { kind: 'transaction' };
export const CREATED_AT = new Date('2026-03-01T00:00:00.000Z');

const DAY_MS = 24 * 60 * 60 * 1000;

/** The UTC day of a `YYYY-MM-DD` date: enough for the fake `dayBounds`. */
export function utcDay(date: string): { start: Date; end: Date } {
  const start = new Date(`${date}T00:00:00.000Z`);
  return { start, end: new Date(start.getTime() + DAY_MS) };
}

export interface ReferencesOptions {
  /** The owner of the stored Goal; `null` = no such Goal. */
  goalWorkspaceId?: string | null;
  projectArchived?: boolean;
  goal?: Partial<GoalLockView>;
  /** Overrides of `goal` for one Goal ID, as the locked row answers it. */
  goalById?: Record<string, Partial<GoalLockView>>;
  /** The history rows the fake returns, oldest first. */
  transitions?: Transition[];
  /** `findForShare` answers `null` after the unlocked read found the Goal. */
  vanishes?: boolean;
  /** Overrides the UTC day of the fake `dayBounds`. */
  bounds?: { start: Date; end: Date };
  /** The owner and Project the fake `findRefsByIds` answers per Goal ID; `null` = unknown ID. */
  refsById?: Record<string, { workspaceId: string; projectId: string } | null>;
  /** What the fake `unarchivedOfProject` answers. */
  unarchivedRows?: { id: string; completed: boolean }[];
  /** What the fake `ProjectReferences.stateOf` throws; it answers the archive state when absent. */
  stateRefusal?: 'not_found' | 'forbidden';
  /** What the fake `idsOfProject` answers. */
  projectGoalIds?: string[];
  /** The Goal rows the fake `summariesOf` knows, by ID. */
  goalRows?: {
    id: string;
    name: string;
    archived: boolean;
    completed: boolean;
    projectId: string;
  }[];
  /** The Projects the fake `ProjectReferences.summariesOf` knows, by ID. */
  projectRows?: { id: string; name: string; archived: boolean }[];
  /** What the fake `ProjectReferences.activeOf` answers. */
  activeProjects?: { id: string; name: string; priority: Priority }[];
  /** The Goal rows the fake `GoalRepository.prioritiesOf` knows, by ID. */
  priorityRows?: { id: string; priority: Priority; projectId: string }[];
  /** The Project priorities the fake `ProjectReferences.prioritiesOf` knows, by ID. */
  projectPriorities?: Record<string, Priority>;
  /** The rows the fake `GoalRepository.priorityAndProgressOf` knows, by ID. */
  priorityAndProgressRows?: {
    id: string;
    priority: Priority;
    progress: number;
  }[];
  /** The latest `completed` transition per Goal ID the fake `latestCompletionsOf` knows. */
  completions?: Record<string, Date>;
  /** What the fake `GoalRepository.eligibleIn` answers. */
  eligibleRows?: {
    id: string;
    name: string;
    priority: Priority;
    projectId: string;
  }[];
}

class FakeGoalRepository extends GoalRepository {
  archiveWithProject() {
    return Promise.reject(new Error('unused'));
  }

  restoreWithProject() {
    return Promise.reject(new Error('unused'));
  }

  constructor(
    private readonly log: string[],
    private readonly options: ReferencesOptions,
    readonly calls: {
      method: string;
      args: unknown[];
      tx: TransactionContext;
    }[],
  ) {
    super();
  }

  findById(id: string, tx: TransactionContext) {
    this.log.push('findById');
    this.calls.push({ method: 'findById', args: [id], tx });
    if (this.options.goalWorkspaceId === null) return Promise.resolve(null);
    return Promise.resolve({
      workspaceId: this.options.goalWorkspaceId ?? CALLER.workspaceId,
      goal: {
        id,
        projectId: PROJECT_ID,
        name: 'Run',
        description: null,
        priority: 'P2',
        status: 'active',
        archived: false,
        progress: 0,
        deadline: null,
        version: 1,
        createdAt: CREATED_AT,
      } as GoalView,
    });
  }

  findForShare(id: string, tx: TransactionContext) {
    this.log.push('findForShare');
    this.calls.push({ method: 'findForShare', args: [id], tx });
    if (this.options.vanishes) return Promise.resolve(null);
    return Promise.resolve({
      status: 'active',
      archived: false,
      createdAt: CREATED_AT,
      ...this.options.goal,
      ...this.options.goalById?.[id],
    } as GoalLockView);
  }

  findRefsByIds(ids: string[], tx: TransactionContext) {
    this.log.push('repo.findRefsByIds');
    this.calls.push({ method: 'repo.findRefsByIds', args: [ids], tx });
    return Promise.resolve(
      ids.flatMap((id) => {
        const ref = this.options.refsById?.[id];
        if (ref === null) return [];
        return [
          {
            id,
            workspaceId: ref?.workspaceId ?? CALLER.workspaceId,
            projectId: ref?.projectId ?? PROJECT_ID,
          },
        ];
      }),
    );
  }

  findManyForShare(ids: string[], tx: TransactionContext) {
    this.log.push('repo.findManyForShare');
    this.calls.push({ method: 'repo.findManyForShare', args: [ids], tx });
    if (this.options.vanishes) return Promise.resolve([]);
    return Promise.resolve(
      [...ids].sort().map(
        (id) =>
          ({
            id,
            status: 'active',
            archived: false,
            createdAt: CREATED_AT,
            ...this.options.goal,
            ...this.options.goalById?.[id],
          }) as GoalLockView & { id: string },
      ),
    );
  }

  setProgress() {
    return Promise.reject(new Error('unused'));
  }

  appendProgressEvent() {
    return Promise.reject(new Error('unused'));
  }

  transitionsOf(id: string, tx: TransactionContext) {
    this.log.push('transitionsOf');
    this.calls.push({ method: 'transitionsOf', args: [id], tx });
    return Promise.resolve(this.options.transitions ?? []);
  }

  goalIdsWithProgressIn() {
    return Promise.reject(new Error('unused'));
  }

  startAndEndProgressOf() {
    return Promise.reject(new Error('unused'));
  }

  progressEventPageOf() {
    return Promise.reject(new Error('unused'));
  }

  unarchivedOfProject(
    projectId: string,
    workspaceId: string,
    tx: TransactionContext,
  ) {
    this.log.push('repo.unarchivedOfProject');
    this.calls.push({
      method: 'repo.unarchivedOfProject',
      args: [projectId, workspaceId],
      tx,
    });
    return Promise.resolve(this.options.unarchivedRows ?? []);
  }

  idsOfProject(projectId: string, workspaceId: string, tx: TransactionContext) {
    this.log.push('repo.idsOfProject');
    this.calls.push({
      method: 'repo.idsOfProject',
      args: [projectId, workspaceId],
      tx,
    });
    return Promise.resolve(this.options.projectGoalIds ?? []);
  }

  summariesOf(goalIds: string[], workspaceId: string, tx: TransactionContext) {
    this.log.push('repo.summariesOf');
    this.calls.push({
      method: 'repo.summariesOf',
      args: [goalIds, workspaceId],
      tx,
    });
    return Promise.resolve(
      (this.options.goalRows ?? []).filter((row) => goalIds.includes(row.id)),
    );
  }

  prioritiesOf(goalIds: string[], workspaceId: string, tx: TransactionContext) {
    this.log.push('repo.prioritiesOf');
    this.calls.push({
      method: 'repo.prioritiesOf',
      args: [goalIds, workspaceId],
      tx,
    });
    return Promise.resolve(
      (this.options.priorityRows ?? []).filter((row) =>
        goalIds.includes(row.id),
      ),
    );
  }

  priorityAndProgressOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ) {
    this.log.push('repo.priorityAndProgressOf');
    this.calls.push({
      method: 'repo.priorityAndProgressOf',
      args: [goalIds, workspaceId],
      tx,
    });
    return Promise.resolve(
      (this.options.priorityAndProgressRows ?? []).filter((row) =>
        goalIds.includes(row.id),
      ),
    );
  }

  latestCompletionsOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ) {
    this.log.push('repo.latestCompletionsOf');
    this.calls.push({
      method: 'repo.latestCompletionsOf',
      args: [goalIds, workspaceId],
      tx,
    });
    return Promise.resolve(
      Object.entries(this.options.completions ?? {})
        .filter(([goalId]) => goalIds.includes(goalId))
        .map(([goalId, completedAt]) => ({ goalId, completedAt })),
    );
  }

  eligibleIn(query: unknown, tx: TransactionContext) {
    this.log.push('repo.eligibleIn');
    this.calls.push({ method: 'repo.eligibleIn', args: [query], tx });
    return Promise.resolve(this.options.eligibleRows ?? []);
  }

  create() {
    return Promise.reject(new Error('unused'));
  }
  update() {
    return Promise.reject(new Error('unused'));
  }
  archive() {
    return Promise.reject(new Error('unused'));
  }
  restore() {
    return Promise.reject(new Error('unused'));
  }
  complete() {
    return Promise.reject(new Error('unused'));
  }
  reopen() {
    return Promise.reject(new Error('unused'));
  }
  list() {
    return Promise.reject(new Error('unused'));
  }
  countByProject() {
    return Promise.reject(new Error('unused'));
  }
}

/** `GoalReferences` over a fake port, fake `ProjectReferences` and fake `WeekCalendar`; `log` is the call order. */
export function setupReferences(options: ReferencesOptions = {}) {
  const log: string[] = [];
  const calls: {
    method: string;
    args: unknown[];
    tx: TransactionContext;
  }[] = [];
  const projects = {
    lockOfChild: (ref: unknown, tx: TransactionContext) => {
      log.push('lockOfChild');
      calls.push({ method: 'lockOfChild', args: [ref], tx });
      return Promise.resolve({ archived: options.projectArchived ?? false });
    },
    lockOfChildren: (ref: unknown, tx: TransactionContext) => {
      log.push('lockOfChildren');
      calls.push({ method: 'lockOfChildren', args: [ref], tx });
      const wanted = (ref as { projectIds: string[] }).projectIds;
      return Promise.resolve(
        new Map(
          wanted.map((id) => [
            id,
            { archived: options.projectArchived ?? false },
          ]),
        ),
      );
    },
    stateOf: (ref: unknown, tx: TransactionContext) => {
      log.push('projects.stateOf');
      calls.push({ method: 'projects.stateOf', args: [ref], tx });
      if (options.stateRefusal === 'not_found') {
        return Promise.reject(new WorkspaceResourceNotFoundError('project'));
      }
      if (options.stateRefusal === 'forbidden') {
        return Promise.reject(new WorkspaceAccessDeniedError());
      }
      return Promise.resolve({ archived: options.projectArchived ?? false });
    },
    activeOf: (ref: unknown, tx: TransactionContext) => {
      log.push('projects.activeOf');
      calls.push({ method: 'projects.activeOf', args: [ref], tx });
      return Promise.resolve(options.activeProjects ?? []);
    },
    prioritiesOf: (ref: unknown, tx: TransactionContext) => {
      log.push('projects.prioritiesOf');
      calls.push({ method: 'projects.prioritiesOf', args: [ref], tx });
      const wanted = (ref as { projectIds: string[] }).projectIds;
      return Promise.resolve(
        new Map(
          Object.entries(options.projectPriorities ?? {}).filter(([id]) =>
            wanted.includes(id),
          ),
        ),
      );
    },
    summariesOf: (ref: unknown, tx: TransactionContext) => {
      log.push('projects.summariesOf');
      calls.push({ method: 'projects.summariesOf', args: [ref], tx });
      const wanted = (ref as { projectIds: string[] }).projectIds;
      return Promise.resolve(
        new Map(
          (options.projectRows ?? [])
            .filter((row) => wanted.includes(row.id))
            .map((row) => [row.id, row] as const),
        ),
      );
    },
  } as unknown as ProjectReferences;
  const weeks = {
    dayBounds: (workspaceId: string, date: string, tx: TransactionContext) => {
      log.push('dayBounds');
      calls.push({ method: 'dayBounds', args: [workspaceId, date], tx });
      return Promise.resolve(options.bounds ?? utcDay(date));
    },
  } as unknown as WeekCalendar;
  const goals = new FakeGoalRepository(log, options, calls);
  return {
    log,
    calls,
    references: new GoalReferences(goals, projects, weeks),
  };
}
