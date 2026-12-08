import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import { WeekRepository } from '../application/week-repository.js';

export class PrismaWeekRepository extends WeekRepository {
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
      await client.$executeRaw`
        INSERT INTO app.weeks (workspace_id, week_start)
        VALUES (${workspaceId}::uuid, ${weekStart}::date)
        ON CONFLICT (workspace_id, week_start) DO NOTHING`;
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
