import type { TransactionContext } from '../../../common/unit-of-work.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import { TimeZoneHistoryRepository } from '../application/time-zone-history-repository.js';
import type { TimeZoneEntry } from '../domain/week.js';

interface EntryRow {
  time_zone: string;
  effective_from_week: string;
}

export class PrismaTimeZoneHistoryRepository extends TimeZoneHistoryRepository {
  async insert(
    entry: TimeZoneEntry & { workspaceId: string },
    tx: TransactionContext,
  ): Promise<void> {
    await prismaClientOf(tx).$executeRaw`
      INSERT INTO app.workspace_time_zones (workspace_id, time_zone, effective_from_week)
      VALUES (${entry.workspaceId}::uuid, ${entry.timeZone}, ${entry.effectiveFromWeek}::date)`;
  }

  async listOf(
    workspaceId: string,
    tx: TransactionContext,
  ): Promise<TimeZoneEntry[]> {
    const rows = await prismaClientOf(tx).$queryRaw<EntryRow[]>`
      SELECT time_zone, to_char(effective_from_week, 'YYYY-MM-DD') AS effective_from_week
      FROM app.workspace_time_zones WHERE workspace_id = ${workspaceId}::uuid`;
    return rows.map((row) => ({
      timeZone: row.time_zone,
      effectiveFromWeek: row.effective_from_week,
    }));
  }
}
