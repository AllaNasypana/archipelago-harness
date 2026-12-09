import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ContributionRepository,
  type ContributionListFilter,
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

function toStored(row: ContributionRow): StoredContribution {
  return {
    id: row.id,
    goalId: row.goal_id,
    date: row.date,
    durationMinutes: row.duration_minutes,
    note: row.note,
    version: row.version,
  };
}

export class PrismaContributionRepository extends ContributionRepository {
  async list(
    filter: ContributionListFilter,
    tx: TransactionContext,
  ): Promise<StoredContribution[]> {
    const terms = [Prisma.sql`workspace_id = ${filter.workspaceId}::uuid`];
    if (filter.from !== null)
      terms.push(Prisma.sql`date >= ${filter.from}::date`);
    if (filter.to !== null) terms.push(Prisma.sql`date <= ${filter.to}::date`);
    if (filter.goalIds !== null) {
      terms.push(Prisma.sql`goal_id = ANY(${filter.goalIds}::uuid[])`);
    }
    if (filter.after !== null) {
      terms.push(
        Prisma.sql`(date < ${filter.after.date}::date
          OR (date = ${filter.after.date}::date AND id < ${filter.after.id}::uuid))`,
      );
    }
    const rows = await prismaClientOf(tx).$queryRaw<ContributionRow[]>`
      SELECT id::text AS id, goal_id::text AS goal_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version
      FROM app.contributions
      WHERE ${Prisma.join(terms, ' AND ')}
      ORDER BY date DESC, id DESC
      LIMIT ${filter.take}`;
    return rows.map(toStored);
  }

  /** No lock: a repeat reads the row as stored now. */
  async findByRequestId(
    workspaceId: string,
    requestId: string,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    const rows = await prismaClientOf(tx).$queryRaw<ContributionRow[]>`
      SELECT id::text AS id, goal_id::text AS goal_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version
      FROM app.contributions
      WHERE workspace_id = ${workspaceId}::uuid AND request_id = ${requestId}::uuid`;
    return rows[0] ? toStored(rows[0]) : null;
  }

  /**
   * Raw insert: the typed client maps `date` to `DateTime`, so it stays a `YYYY-MM-DD` string
   * (ADR-006). `DO NOTHING` keeps the transaction usable when the key is taken: the result is `null`.
   */
  async create(
    input: NewContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    const rows = await prismaClientOf(tx).$queryRaw<ContributionRow[]>`
      INSERT INTO app.contributions
        (workspace_id, goal_id, date, duration_minutes, note, request_id)
      VALUES (
        ${input.workspaceId}::uuid, ${input.goalId}::uuid, ${input.date}::date,
        ${input.durationMinutes}, ${input.note}, ${input.requestId}::uuid)
      ON CONFLICT (workspace_id, request_id) DO NOTHING
      RETURNING id::text AS id, goal_id::text AS goal_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version`;
    return rows[0] ? toStored(rows[0]) : null;
  }
}
