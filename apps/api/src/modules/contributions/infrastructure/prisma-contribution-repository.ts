import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ContributionRepository,
  type ContributionListFilter,
  type ContributionTotalFilter,
  type DeleteContributionInput,
  type NewContribution,
  type StoredContribution,
  type StoredContributionOwned,
  type UpdatedContribution,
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

function termsOf(filter: {
  workspaceId: string;
  from: string | null;
  to: string | null;
  goalIds: string[] | null;
}): Prisma.Sql[] {
  const terms = [Prisma.sql`workspace_id = ${filter.workspaceId}::uuid`];
  if (filter.from !== null)
    terms.push(Prisma.sql`date >= ${filter.from}::date`);
  if (filter.to !== null) terms.push(Prisma.sql`date <= ${filter.to}::date`);
  if (filter.goalIds !== null) {
    terms.push(Prisma.sql`goal_id = ANY(${filter.goalIds}::uuid[])`);
  }
  return terms;
}

export class PrismaContributionRepository extends ContributionRepository {
  async list(
    filter: ContributionListFilter,
    tx: TransactionContext,
  ): Promise<StoredContribution[]> {
    const terms = termsOf(filter);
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

  async minutesByGoalAndDay(
    query: { workspaceId: string; from: string; before: string },
    tx: TransactionContext,
  ): Promise<{ goalId: string; date: string; minutes: number }[]> {
    const rows = await prismaClientOf(tx).$queryRaw<
      { goal_id: string; date: string; minutes: bigint }[]
    >`
      SELECT goal_id::text AS goal_id, to_char(date, 'YYYY-MM-DD') AS date,
        SUM(duration_minutes)::bigint AS minutes
      FROM app.contributions
      WHERE workspace_id = ${query.workspaceId}::uuid
        AND date >= ${query.from}::date AND date < ${query.before}::date
      GROUP BY goal_id, app.contributions.date`;
    return rows.map((row) => ({
      goalId: row.goal_id,
      date: row.date,
      minutes: Number(row.minutes),
    }));
  }

  async allTimeMinutesByGoal(
    query: { workspaceId: string; goalIds: string[] },
    tx: TransactionContext,
  ): Promise<{ goalId: string; minutes: number }[]> {
    const terms = termsOf({ ...query, from: null, to: null });
    const rows = await prismaClientOf(tx).$queryRaw<
      { goal_id: string; minutes: bigint }[]
    >`
      SELECT goal_id::text AS goal_id, SUM(duration_minutes)::bigint AS minutes
      FROM app.contributions
      WHERE ${Prisma.join(terms, ' AND ')}
      GROUP BY goal_id`;
    return rows.map((row) => ({
      goalId: row.goal_id,
      minutes: Number(row.minutes),
    }));
  }

  async total(
    filter: ContributionTotalFilter,
    tx: TransactionContext,
  ): Promise<{ totalMinutes: number; count: number }> {
    const terms = termsOf(filter);
    if (filter.excludeId !== null) {
      terms.push(Prisma.sql`id <> ${filter.excludeId}::uuid`);
    }
    const [row] = await prismaClientOf(tx).$queryRaw<
      { total_minutes: bigint; count: bigint }[]
    >`
      SELECT COALESCE(SUM(duration_minutes), 0)::bigint AS total_minutes,
        COUNT(*)::bigint AS count
      FROM app.contributions
      WHERE ${Prisma.join(terms, ' AND ')}`;
    return {
      totalMinutes: Number(row!.total_minutes),
      count: Number(row!.count),
    };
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

  /** No lock: the row of any Workspace, for the load-then-check (ADR-011). */
  async findById(
    id: string,
    tx: TransactionContext,
  ): Promise<StoredContributionOwned | null> {
    const rows = await prismaClientOf(tx).$queryRaw<
      (ContributionRow & { workspace_id: string })[]
    >`
      SELECT id::text AS id, goal_id::text AS goal_id, workspace_id::text AS workspace_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version
      FROM app.contributions
      WHERE id = ${id}::uuid`;
    const row = rows[0];
    return row ? { ...toStored(row), workspaceId: row.workspace_id } : null;
  }

  /** `goal_id` and `request_id` are never set; the row must still hold `version` and `expectedDate` (ADR-012). */
  async update(
    input: UpdatedContribution,
    tx: TransactionContext,
  ): Promise<StoredContribution | null> {
    const rows = await prismaClientOf(tx).$queryRaw<ContributionRow[]>`
      UPDATE app.contributions SET
        date = ${input.date}::date, duration_minutes = ${input.durationMinutes},
        note = ${input.note}, updated_at = now(), version = version + 1
      WHERE id = ${input.id}::uuid AND workspace_id = ${input.workspaceId}::uuid
        AND version = ${input.version} AND date = ${input.expectedDate}::date
      RETURNING id::text AS id, goal_id::text AS goal_id,
        to_char(date, 'YYYY-MM-DD') AS date, duration_minutes, note, version`;
    return rows[0] ? toStored(rows[0]) : null;
  }

  async delete(
    input: DeleteContributionInput,
    tx: TransactionContext,
  ): Promise<boolean> {
    const rows = await prismaClientOf(tx).$queryRaw<{ id: string }[]>`
      DELETE FROM app.contributions
      WHERE id = ${input.id}::uuid AND workspace_id = ${input.workspaceId}::uuid
        AND date = ${input.expectedDate}::date
      RETURNING id::text AS id`;
    return rows.length === 1;
  }
}
