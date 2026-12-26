import type { TransactionContext } from '../../../common/unit-of-work.js';

export interface NewContribution {
  workspaceId: string;
  goalId: string;
  date: string;
  durationMinutes: number;
  note: string | null;
  requestId: string;
}

export interface StoredContribution {
  id: string;
  goalId: string;
  date: string;
  durationMinutes: number;
  note: string | null;
  version: number;
}

export type StoredContributionOwned = StoredContribution & {
  workspaceId: string;
};

export interface UpdatedContribution {
  id: string;
  workspaceId: string;
  version: number;
  expectedDate: string;
  date: string;
  durationMinutes: number;
  note: string | null;
}

export interface DeleteContributionInput {
  id: string;
  workspaceId: string;
  expectedDate: string;
}

export interface ContributionListFilter {
  workspaceId: string;
  from: string | null;
  to: string | null;
  goalIds: string[] | null;
  after: { date: string; id: string } | null;
  take: number;
}

export interface ContributionTotalFilter {
  workspaceId: string;
  from: string | null;
  to: string | null;
  goalIds: string[] | null;
  excludeId: string | null;
}

export abstract class ContributionRepository {
  abstract findByRequestId(
    workspaceId: string,
    requestId: string,
    tx: TransactionContext,
  ): Promise<StoredContribution | null>;

  /** Keyset page by `(date desc, id desc)`, at most `take` rows, Workspace-scoped. */
  abstract list(
    filter: ContributionListFilter,
    tx: TransactionContext,
  ): Promise<StoredContribution[]>;

  /** Sum of minutes and number of the matching rows, Workspace-scoped; `excludeId` leaves one row out. */
  abstract total(
    filter: ContributionTotalFilter,
    tx: TransactionContext,
  ): Promise<{ totalMinutes: number; count: number }>;

  /** Minutes per Goal and day over `from` (inclusive) .. `before` (exclusive), any Goal state. */
  abstract minutesByGoalAndDay(
    query: { workspaceId: string; from: string; before: string },
    tx: TransactionContext,
  ): Promise<{ goalId: string; date: string; minutes: number }[]>;

  /** Minutes per Goal over all dates, no Goal-state filter; a Goal without any has no row. */
  abstract allTimeMinutesByGoal(
    query: { workspaceId: string; goalIds: string[] },
    tx: TransactionContext,
  ): Promise<{ goalId: string; minutes: number }[]>;

  /** `null` when the `requestId` is already taken in the Workspace (the first request wins, ADR-016). */
  abstract create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null>;

  /** No lock; the row of any Workspace, `null` when the ID is unknown. */
  abstract findById(
    id: string,
    tx: TransactionContext,
  ): Promise<StoredContributionOwned | null>;

  /** Conditional on `version` and `expectedDate`; `null` when no row matches. */
  abstract update(
    input: UpdatedContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null>;

  /** Conditional on the stored date, no `version` (D-04-03); `true` when one row was removed. */
  abstract delete(
    input: DeleteContributionInput,
    tx: TransactionContext,
  ): Promise<boolean>;
}
