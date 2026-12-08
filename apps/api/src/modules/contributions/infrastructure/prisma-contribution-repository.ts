import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ContributionRepository,
  type NewContribution,
  type StoredContribution,
} from '../application/contribution-repository.js';

interface ContributionRow {
  id: string;
  goal_id: string;
  date: string;
  duration_minutes: number;
  note: string | null;
  version: number;
}

export class PrismaContributionRepository extends ContributionRepository {
  /**
   * Raw insert: the typed client maps `date` to `DateTime`, so it stays a `YYYY-MM-DD` string
   * (ADR-006). Any error, including the `request_id` unique index, goes out unchanged.
   */
  async create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution> {
    const rows = await prismaClientOf(tx).$queryRaw<ContributionRow[]>`
      INSERT INTO app.contributions
        (workspace_id, goal_id, date, duration_minutes, note, request_id)
      VALUES (
        ${input.workspaceId}::uuid, ${input.goalId}::uuid, ${input.date}::date,
        ${input.durationMinutes}, ${input.note}, ${input.requestId}::uuid)
      RETURNING id::text AS id, goal_id::text AS goal_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version`;
    const row = rows[0]!;
    return {
      id: row.id,
      goalId: row.goal_id,
      date: row.date,
      durationMinutes: row.duration_minutes,
      note: row.note,
      version: row.version,
    };
  }
}
