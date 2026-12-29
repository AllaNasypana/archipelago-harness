import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import { WeekRepository } from '../application/week-repository.js';

async function insertIfMissing(
  client: ReturnType<typeof prismaClientOf>,
  workspaceId: string,
  weekStart: string,
): Promise<void> {
  await client.$executeRaw`
    INSERT INTO app.weeks (workspace_id, week_start)
    VALUES (${workspaceId}::uuid, ${weekStart}::date)
    ON CONFLICT (workspace_id, week_start) DO NOTHING`;
}

export class PrismaWeekRepository extends WeekRepository {
  async lockForFinalization(
    ref: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<Date | null> {
    const client = prismaClientOf(tx);
    await insertIfMissing(client, ref.workspaceId, ref.weekStart);
    const rows = await client.$queryRaw<{ finalized_at: Date | null }[]>`
      SELECT finalized_at
      FROM app.weeks
      WHERE workspace_id = ${ref.workspaceId}::uuid AND week_start = ${ref.weekStart}::date
      FOR UPDATE`;
    const row = rows[0];
    if (!row) throw new Error('weeks: week row missing after insert');
    return row.finalized_at;
  }

  async markFinalized(
    ref: { workspaceId: string; weekStart: string },
    at: Date,
    tx: TransactionContext,
  ): Promise<void> {
    const updated = await prismaClientOf(tx).$executeRaw`
      UPDATE app.weeks
      SET finalized_at = ${at}
      WHERE workspace_id = ${ref.workspaceId}::uuid AND week_start = ${ref.weekStart}::date
        AND finalized_at IS NULL`;
    if (updated === 0) throw new Error('weeks: no open week row to finalize');
  }

  async finalizedAmong(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalizedAt: Date }[]> {
    if (weekStarts.length === 0) return [];
    const rows = await prismaClientOf(tx).$queryRaw<
      { week_start: string; finalized_at: Date }[]
    >`
      SELECT to_char(week_start, 'YYYY-MM-DD') AS week_start, finalized_at
      FROM app.weeks
      WHERE workspace_id = ${workspaceId}::uuid
        AND week_start = ANY(${weekStarts}::date[])
        AND finalized_at IS NOT NULL`;
    return rows.map((row) => ({
      weekStart: row.week_start,
      finalizedAt: row.finalized_at,
    }));
  }

  /**
   * Per week, in the given order: create the row if missing, then lock it. `FOR SHARE` re-reads
   * the committed row after a finalizer's `FOR UPDATE`, so `finalized` is never a stale value.
   */
  async lockShared(
    workspaceId: string,
    weekStarts: string[],
    tx: TransactionContext,
  ): Promise<{ weekStart: string; finalized: boolean }[]> {
    const client = prismaClientOf(tx);
    const result: { weekStart: string; finalized: boolean }[] = [];
    for (const weekStart of weekStarts) {
      await insertIfMissing(client, workspaceId, weekStart);
      const rows = await client.$queryRaw<{ finalized: boolean }[]>`
        SELECT finalized_at IS NOT NULL AS finalized
        FROM app.weeks
        WHERE workspace_id = ${workspaceId}::uuid AND week_start = ${weekStart}::date
        FOR SHARE`;
      const row = rows[0];
      if (!row) throw new Error('weeks: week row missing after insert');
      result.push({ weekStart, finalized: row.finalized });
    }
    return result;
  }
}
