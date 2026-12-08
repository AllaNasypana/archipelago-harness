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

export abstract class ContributionRepository {
  abstract create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution>;
}
