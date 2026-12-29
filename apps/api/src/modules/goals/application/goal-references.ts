import type { Priority } from '../../../common/priority.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { ProjectReferences } from '../../projects/contracts/index.js';
import { assertWorkspaceResource } from '../../workspaces/contracts/index.js';
import type { WeekCalendar } from '../../weeks/contracts/index.js';
import {
  GoalArchivedError,
  GoalCompletedError,
  GoalNotActiveOnDateError,
  GoalProjectArchivedError,
} from '../domain/errors.js';
import { wasEligibleDuring } from '../domain/goal-activity.js';
import type { GoalRepository } from './goal-repository.js';

export type Caller = { userId: string; workspaceId: string };
export type GoalRef = { goalId: string; projectId: string };
export type GoalRefusal =
  'project_archived' | 'goal_archived' | 'goal_completed';
export type GoalSummary = {
  id: string;
  name: string;
  archived: boolean;
  completed: boolean;
  project: { id: string; name: string; archived: boolean };
};

export type GoalPriorities = {
  goalPriority: Priority;
  projectPriority: Priority;
};

export type GoalPriorityAndProgress = {
  priority: Priority;
  progress: number;
};

export type EligibleGoal = {
  goalId: string;
  name: string;
  priority: Priority;
  project: { id: string; name: string; priority: Priority };
};

/**
 * What `contributions` and `focus` ask of `goals` (BR-014, D-04-08): inside the caller's
 * transaction, locks the Project and then the Goal `FOR SHARE`. `lockForNew` and `lockForExisting`
 * also refuse a Goal that cannot take a Contribution on `date`; `lockForPlan` locks and returns the
 * refused Goals, with no date check; `refOf` only reads the Goal's Project.
 */
export class GoalReferences {
  constructor(
    private readonly goals: GoalRepository,
    private readonly projects: ProjectReferences,
    private readonly weeks: WeekCalendar,
  ) {}

  /** A new Contribution: refuses a Completed, archived or archived-Project Goal (D-04-20). */
  lockForNew(
    ref: { goalId: string; date: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.lock(ref, tx);
  }

  /**
   * An existing Contribution: refuses a Completed, archived or archived-Project Goal (D-04-20,
   * D-05-16); `date` is null for Delete.
   */
  lockForExisting(
    ref: { goalId: string; date: string | null; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.lock(ref, tx);
  }

  /**
   * A plan write (BR-019): locks the distinct Projects, then the Goals, each in one statement in
   * ascending ID, `FOR SHARE`, for references `refsOf` answered. Returns the first refusal of each
   * Goal that is archived, Completed or of an archived Project (BR-021, BR-022); throws no
   * lifecycle error and checks no date.
   */
  async lockForPlan(
    ref: { goals: GoalRef[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, GoalRefusal>> {
    const { goals, caller } = ref;
    const projectIds = [...new Set(goals.map((goal) => goal.projectId))];
    const lockedProjects = await this.projects.lockOfChildren(
      { projectIds, caller },
      tx,
    );
    const projectOf = new Map(
      goals.map((goal) => [goal.goalId, goal.projectId]),
    );
    const refused = new Map<string, GoalRefusal>();
    const goalIds = [...new Set(goals.map((goal) => goal.goalId))];
    const locked = new Map(
      (await this.goals.findManyForShare(goalIds, tx)).map((row) => [
        row.id,
        row,
      ]),
    );
    for (const goalId of goalIds) {
      const goal = locked.get(goalId);
      if (!goal) throw new Error(`Goal ${goalId} is missing`);
      const refusal = refusalOf(
        lockedProjects.get(projectOf.get(goalId)!)!.archived,
        goal,
      );
      if (refusal) refused.set(goalId, refusal);
    }
    return refused;
  }

  /**
   * Many stored or planned Goals in one read, no lock, request order: the first unknown (`404`) or
   * foreign (`403`) Goal in request order is the answer.
   */
  async refsOf(
    ref: { goalIds: string[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef[]> {
    if (ref.goalIds.length === 0) return [];
    const rows = await this.goals.findRefsByIds(ref.goalIds, tx);
    const byId = new Map(rows.map((row) => [row.id, row]));
    return ref.goalIds.map((goalId) => {
      const found = byId.get(goalId);
      assertWorkspaceResource({
        resourceType: 'goal',
        resource: found
          ? { id: goalId, ownerWorkspaceId: found.workspaceId }
          : null,
        caller: ref.caller,
      });
      return { goalId, projectId: found!.projectId };
    });
  }

  /** A stored or planned Goal: no lock, no lifecycle or week check, only the Workspace scope. */
  refOf(
    ref: { goalId: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    return this.ownedGoal(ref.goalId, ref.caller, tx);
  }

  /** The Goal IDs of the caller's Project, no lock (US-04-05-api); `[]` for a foreign or unknown Project. */
  idsOfProject(
    ref: { projectId: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<string[]> {
    return this.goals.idsOfProject(ref.projectId, ref.caller.workspaceId, tx);
  }

  /** The Project's Goals not archived yet, no lock; `[]` for an archived Project (US-06-21-api). */
  async unarchivedOfProject(
    ref: { projectId: string; caller: Caller },
    tx: TransactionContext,
  ): Promise<{ goalId: string; completed: boolean }[]> {
    const { archived } = await this.projects.stateOf(ref, tx);
    if (archived) return [];
    const rows = await this.goals.unarchivedOfProject(
      ref.projectId,
      ref.caller.workspaceId,
      tx,
    );
    return rows.map((row) => ({ goalId: row.id, completed: row.completed }));
  }

  /** The latest `completed` transition of each Goal, no lock; a Goal with none is absent. */
  async latestCompletionsOf(
    ref: { goalIds: string[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, Date>> {
    if (ref.goalIds.length === 0) return new Map();
    const rows = await this.goals.latestCompletionsOf(
      ref.goalIds,
      ref.caller.workspaceId,
      tx,
    );
    return new Map(rows.map((row) => [row.goalId, row.completedAt]));
  }

  /**
   * Name, archived and Completed flags and Project of each Goal, no lock; a missing or foreign ID
   * is a plain `Error`.
   */
  async summariesOf(
    ref: { goalIds: string[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, GoalSummary>> {
    if (ref.goalIds.length === 0) return new Map();
    const rows = await this.goals.summariesOf(
      ref.goalIds,
      ref.caller.workspaceId,
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const projects = await this.projects.summariesOf(
      {
        projectIds: [...new Set(rows.map((row) => row.projectId))],
        caller: ref.caller,
      },
      tx,
    );
    const summaries = new Map<string, GoalSummary>();
    for (const id of ref.goalIds) {
      const goal = byId.get(id);
      if (!goal) throw new Error(`Goal ${id} is missing`);
      summaries.set(id, {
        id,
        name: goal.name,
        archived: goal.archived,
        completed: goal.completed,
        project: projects.get(goal.projectId)!,
      });
    }
    return summaries;
  }

  /**
   * The Goal and Project priority of each Goal, no lock, any lifecycle or archive state (BR-023);
   * a missing or foreign ID is a plain `Error`, the caller ran `refOf`.
   */
  async prioritiesOf(
    ref: { goalIds: string[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, GoalPriorities>> {
    if (ref.goalIds.length === 0) return new Map();
    const rows = await this.goals.prioritiesOf(
      ref.goalIds,
      ref.caller.workspaceId,
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    const projectPriorities = await this.projects.prioritiesOf(
      {
        projectIds: [...new Set(rows.map((row) => row.projectId))],
        caller: ref.caller,
      },
      tx,
    );
    const priorities = new Map<string, GoalPriorities>();
    for (const id of ref.goalIds) {
      const goal = byId.get(id);
      if (!goal) throw new Error(`Goal ${id} is missing`);
      priorities.set(id, {
        goalPriority: goal.priority,
        projectPriority: projectPriorities.get(goal.projectId)!,
      });
    }
    return priorities;
  }

  /** Priority and progress of each Goal, no lock, any state; a missing or foreign ID throws. */
  async priorityAndProgressOf(
    ref: { goalIds: string[]; caller: Caller },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, GoalPriorityAndProgress>> {
    const rows = await this.goals.priorityAndProgressOf(
      ref.goalIds,
      ref.caller.workspaceId,
      tx,
    );
    const byId = new Map(rows.map((row) => [row.id, row]));
    return new Map(
      ref.goalIds.map((id) => {
        const goal = byId.get(id);
        if (!goal) throw new Error(`Goal ${id} is missing`);
        return [id, { priority: goal.priority, progress: goal.progress }];
      }),
    );
  }

  /**
   * The Workspace's Goals, any state, with a Progress Event in `[from, before)`, no lock, in no
   * stated order (D-05-02).
   */
  goalIdsWithProgressIn(
    ref: { caller: Caller; from: Date; before: Date },
    tx: TransactionContext,
  ): Promise<string[]> {
    const { caller, from, before } = ref;
    return this.goals.goalIdsWithProgressIn(
      { workspaceId: caller.workspaceId, from, before },
      tx,
    );
  }

  /**
   * Each Goal's progress just before `from` and just before `before`, `0` without an earlier Event
   * (PRG-AC-32), no lock. Unlike its siblings it never throws for a foreign or unknown ID: that
   * answers `0` / `0`, as only the Workspace's Events are read.
   */
  async startAndEndProgressOf(
    ref: { caller: Caller; goalIds: string[]; from: Date; before: Date },
    tx: TransactionContext,
  ): Promise<ReadonlyMap<string, { start: number; end: number }>> {
    const { caller, goalIds, from, before } = ref;
    const rows = await this.goals.startAndEndProgressOf(
      { workspaceId: caller.workspaceId, goalIds, from, before },
      tx,
    );
    return new Map(
      rows.map(({ goalId, start, end }) => [goalId, { start, end }]),
    );
  }

  /** Active, non-archived Goals of Active Projects, keyset page, no lock (BR-022, US-06-03-api). */
  async eligibleForPlan(
    ref: {
      caller: Caller;
      take: number;
      after: { priority: Priority; name: string; id: string } | null;
    },
    tx: TransactionContext,
  ): Promise<EligibleGoal[]> {
    const projects = await this.projects.activeOf({ caller: ref.caller }, tx);
    if (projects.length === 0) return [];
    const rows = await this.goals.eligibleIn(
      {
        workspaceId: ref.caller.workspaceId,
        projectIds: projects.map((project) => project.id),
        after: ref.after,
        take: ref.take,
      },
      tx,
    );
    const byId = new Map(projects.map((project) => [project.id, project]));
    return rows.map((row) => ({
      goalId: row.id,
      name: row.name,
      priority: row.priority,
      project: byId.get(row.projectId)!,
    }));
  }

  /** The Goal's Project, read with no lock; `404`/`403` outside the caller's Workspace. */
  private async ownedGoal(
    goalId: string,
    caller: Caller,
    tx: TransactionContext,
  ): Promise<GoalRef> {
    const found = await this.goals.findById(goalId, tx);
    assertWorkspaceResource({
      resourceType: 'goal',
      resource: found && {
        id: found.goal.id,
        ownerWorkspaceId: found.workspaceId,
      },
      caller,
    });
    return { goalId, projectId: found!.goal.projectId };
  }

  private async lock(
    ref: { goalId: string; date: string | null; caller: Caller },
    tx: TransactionContext,
  ): Promise<GoalRef> {
    const { goalId, date, caller } = ref;
    const { projectId } = await this.ownedGoal(goalId, caller, tx);
    const project = await this.projects.lockOfChild({ projectId, caller }, tx);
    const goal = await this.goals.findForShare(goalId, tx);
    if (!goal) throw new Error(`Goal ${goalId} is missing`);

    const refusal = refusalOf(project.archived, goal);
    if (refusal === 'project_archived') throw new GoalProjectArchivedError();
    if (refusal === 'goal_archived') throw new GoalArchivedError();
    if (refusal === 'goal_completed') throw new GoalCompletedError();
    if (date !== null) {
      const day = await this.weeks.dayBounds(caller.workspaceId, date, tx);
      if (day.end > goal.createdAt) {
        const transitions = await this.goals.transitionsOf(goalId, tx);
        if (
          !wasEligibleDuring(goal.createdAt, transitions, day.start, day.end)
        ) {
          throw new GoalNotActiveOnDateError();
        }
      }
    }
    return { goalId, projectId };
  }
}

/** Project archived, then Goal archived, then Completed: the first that holds. */
function refusalOf(
  projectArchived: boolean,
  goal: { archived: boolean; status: string },
): GoalRefusal | null {
  if (projectArchived) return 'project_archived';
  if (goal.archived) return 'goal_archived';
  return goal.status === 'completed' ? 'goal_completed' : null;
}
