import type { Priority } from '../../../common/priority.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import type { GoalArchiveView, GoalStatus } from '../domain/goal-filters.js';
import type { Transition } from '../domain/goal-activity.js';
import type { GoalCursor } from './goal-cursor.js';
import type { ProgressEventCursor } from './progress-event-cursor.js';

export interface NewGoal {
  workspaceId: string;
  projectId: string;
  name: string;
  nameKey: string;
  description: string | null;
  priority: Priority;
  deadline: string | null;
}

export interface UpdateGoalFields {
  id: string;
  version: number;
  name: string;
  nameKey: string;
  description: string | null;
  priority: Priority;
  deadline: string | null;
}

export interface NewProgressEvent {
  workspaceId: string;
  goalId: string;
  previousProgress: number;
  newProgress: number;
  note: string | null;
  occurredAt: Date;
}

export interface ProgressEventRow {
  id: string;
  previousProgress: number;
  newProgress: number;
  note: string | null;
  occurredAt: Date;
}

export interface GoalView {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  priority: Priority;
  status: GoalStatus;
  archived: boolean;
  /** Archived together with its Project (D43); `false` when not archived or archived on its own. */
  archivedWithProject: boolean;
  progress: number;
  deadline: string | null;
  version: number;
  createdAt: Date;
}

export type GoalDetailsView = GoalView & {
  project: { id: string; name: string; archived: boolean };
};

export type GoalReadView = GoalDetailsView & { overdue: boolean };

export interface GoalLockView {
  status: GoalStatus;
  archived: boolean;
  createdAt: Date;
}

export interface ProjectGoalCount {
  projectId: string;
  goalCount: number;
}

// Port.
export abstract class GoalRepository {
  /** Inserts a Goal; rejects with `GoalNameTakenError` when `(projectId, nameKey)` exists. */
  abstract create(goal: NewGoal, tx: TransactionContext): Promise<GoalView>;

  /**
   * One conditional write of the four fields: `null` when no row matches id + `version` and a
   * non-archived Goal; rejects `GoalNameTakenError` when `(projectId, nameKey)` exists.
   */
  abstract update(
    fields: UpdateGoalFields,
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /**
   * One conditional write: sets `archived_at = at`, `version + 1` where the Goal is not archived and
   * adds one `archived` history row at `at`; `null` (no write, no row) when no row matches.
   */
  abstract archive(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /**
   * Archives every non-archived Goal of the Project in the Workspace at `at`: marks it archived
   * with the Project, `version + 1`, one `archived` history row each; locks them in ascending ID.
   * Returns the IDs changed, ascending.
   */
  abstract archiveWithProject(
    projectId: string,
    workspaceId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]>;

  /**
   * Mirror of `archiveWithProject`: only the Goals marked archived with the Project, clearing
   * the mark; history kind `restored`.
   */
  abstract restoreWithProject(
    projectId: string,
    workspaceId: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<string[]>;

  /**
   * Mirror of `archive`: clears `archived_at` (and the Project mark) where the Goal is archived;
   * history kind `restored`.
   */
  abstract restore(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /** One guarded write: Active, non-archived, progress 100 becomes Completed, `version + 1`, history kind `completed` at `at`; `null` (no write, no row) when no row matches. */
  abstract complete(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /** Mirror of `complete`: Completed, non-archived becomes Active, progress kept; history kind `reopened`. */
  abstract reopen(
    id: string,
    at: Date,
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /**
   * One conditional write of `progress`, `updated_at` and `version + 1` on id + `version` + the
   * stored `previousProgress` of an active, non-archived Goal; `null` (stale, Archived or
   * Completed) when no row matches. Status and archive state are untouched.
   */
  abstract setProgress(
    fields: {
      id: string;
      version: number;
      previousProgress: number;
      progress: number;
    },
    tx: TransactionContext,
  ): Promise<GoalView | null>;

  /** Appends one immutable Progress Event; there is no update or delete (BR-017). */
  abstract appendProgressEvent(
    event: NewProgressEvent,
    tx: TransactionContext,
  ): Promise<void>;

  /** By ID only: no Workspace and no archive filter; the owner stays beside the view. */
  abstract findById(
    id: string,
    tx: TransactionContext,
  ): Promise<{ workspaceId: string; goal: GoalView } | null>;

  /** Goals of one Workspace in the total order (priority, name `uk-x-icu`, id), at most `take`, after the cursor tuple. */
  abstract list(
    query: {
      workspaceId: string;
      view: GoalArchiveView;
      status: GoalStatus | null;
      projectId: string | null;
      priority: Priority | null;
      after: GoalCursor | null;
      take: number;
    },
    tx: TransactionContext,
  ): Promise<GoalView[]>;

  /** Every Goal of the Workspace (any status, archived or not), one row per Project that has any, by `projectId`. */
  abstract countByProject(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<ProjectGoalCount[]>;

  /** Re-reads the Goal and holds its row `FOR SHARE` until `tx` ends; `null` when it does not exist. */
  abstract findForShare(
    id: string,
    tx: TransactionContext,
  ): Promise<GoalLockView | null>;

  /**
   * Id, Workspace and Project of each given Goal, no Workspace filter, no lock; an unknown ID
   * yields no row.
   */
  abstract findRefsByIds(
    ids: string[],
    tx: TransactionContext,
  ): Promise<{ id: string; workspaceId: string; projectId: string }[]>;

  /** The given Goals ascending by ID, `FOR SHARE` until `tx` ends; an unknown ID yields no row. */
  abstract findManyForShare(
    ids: string[],
    tx: TransactionContext,
  ): Promise<(GoalLockView & { id: string })[]>;

  /** Priority and progress of each given Goal of the Workspace, any state, no lock. */
  abstract priorityAndProgressOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority; progress: number }[]>;

  /** Goal IDs of one Project in the Workspace: any archive state or status, no lock. */
  abstract idsOfProject(
    projectId: string,
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<string[]>;

  /** Goals of one Project not archived, any status, in the Workspace, by ID; no lock. */
  abstract unarchivedOfProject(
    projectId: string,
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; completed: boolean }[]>;

  /** Priority and Project of the Workspace's Goals, any state, no lock; others yield no row. */
  abstract prioritiesOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ id: string; priority: Priority; projectId: string }[]>;

  /** Goal columns for the given IDs of the Workspace, no lock; foreign or unknown IDs are absent. */
  abstract summariesOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<
    {
      id: string;
      name: string;
      archived: boolean;
      completed: boolean;
      projectId: string;
    }[]
  >;

  /** Latest `completed` transition of each given Goal of the Workspace; none: no entry. */
  abstract latestCompletionsOf(
    goalIds: string[],
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<{ goalId: string; completedAt: Date }[]>;

  /** Active, non-archived Goals of the given Projects, keyset (priority, name, id); no lock. */
  abstract eligibleIn(
    query: {
      workspaceId: string;
      projectIds: string[];
      after: GoalCursor | null;
      take: number;
    },
    tx: TransactionContext,
  ): Promise<
    { id: string; name: string; priority: Priority; projectId: string }[]
  >;

  /** The lifecycle history of one Goal, oldest first, ties in write order. */
  abstract transitionsOf(
    id: string,
    tx: TransactionContext,
  ): Promise<Transition[]>;

  /**
   * IDs of the Workspace's Goals, any state, with a Progress Event in `[from, before)`; each once,
   * no lock.
   */
  abstract goalIdsWithProgressIn(
    query: { workspaceId: string; from: Date; before: Date },
    tx: TransactionContext,
  ): Promise<string[]>;

  /**
   * One row for every given ID: the new value of the last Event of the Workspace before `from`
   * and before `before`, `0` without one; of two with one timestamp the greater ID; no lock.
   */
  abstract startAndEndProgressOf(
    query: { workspaceId: string; goalIds: string[]; from: Date; before: Date },
    tx: TransactionContext,
  ): Promise<{ goalId: string; start: number; end: number }[]>;

  /** One statement, one snapshot: a page of Events (newest first) and the count of all of them. */
  abstract progressEventPageOf(
    query: {
      goalId: string;
      workspaceId: string;
      after: ProgressEventCursor | null;
      take: number;
    },
    tx: TransactionContext,
  ): Promise<{ rows: ProgressEventRow[]; totalCount: number }>;
}
