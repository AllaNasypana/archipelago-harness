import type { TransactionContext } from '../../../common/unit-of-work.js';
import { Prisma } from '../../../infrastructure/database/generated/prisma/client.js';
import { prismaClientOf } from '../../../infrastructure/database/prisma-unit-of-work.js';
import {
  ReflectionAnswersRepository,
  type StoredAnswers,
} from '../application/reflection-answers-repository.js';
import type { WeekAnswers } from '../domain/week-answers.js';

const answerColumns = Prisma.sql`went_well, did_not_go_as_planned, will_change_next_week, version`;

type AnswersRow = {
  went_well: string;
  did_not_go_as_planned: string;
  will_change_next_week: string;
  version: number;
};

const storedOf = (row: AnswersRow | undefined): StoredAnswers | null =>
  row
    ? {
        wentWell: row.went_well,
        didNotGoAsPlanned: row.did_not_go_as_planned,
        willChangeNextWeek: row.will_change_next_week,
        version: row.version,
      }
    : null;

export class PrismaReflectionAnswersRepository extends ReflectionAnswersRepository {
  async find(
    { workspaceId, weekStart }: { workspaceId: string; weekStart: string },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null> {
    const rows = await prismaClientOf(tx).$queryRaw<AnswersRow[]>`
      SELECT ${answerColumns} FROM app.reflection_answers
      WHERE workspace_id = ${workspaceId}::uuid AND week_start = ${weekStart}::date`;
    return storedOf(rows[0]);
  }

  async insertFirst(
    input: { workspaceId: string; weekStart: string; answers: WeekAnswers },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null> {
    const { workspaceId, weekStart, answers } = input;
    const rows = await prismaClientOf(tx).$queryRaw<AnswersRow[]>`
      INSERT INTO app.reflection_answers
        (workspace_id, week_start, went_well, did_not_go_as_planned, will_change_next_week)
      VALUES (${workspaceId}::uuid, ${weekStart}::date, ${answers.wentWell},
        ${answers.didNotGoAsPlanned}, ${answers.willChangeNextWeek})
      ON CONFLICT (workspace_id, week_start) DO NOTHING
      RETURNING ${answerColumns}`;
    return storedOf(rows[0]);
  }

  async update(
    input: {
      workspaceId: string;
      weekStart: string;
      expectedVersion: number;
      answers: WeekAnswers;
    },
    tx: TransactionContext,
  ): Promise<StoredAnswers | null> {
    const { workspaceId, weekStart, expectedVersion, answers } = input;
    const rows = await prismaClientOf(tx).$queryRaw<AnswersRow[]>`
      UPDATE app.reflection_answers
      SET went_well = ${answers.wentWell},
        did_not_go_as_planned = ${answers.didNotGoAsPlanned},
        will_change_next_week = ${answers.willChangeNextWeek},
        version = version + 1
      WHERE workspace_id = ${workspaceId}::uuid AND week_start = ${weekStart}::date
        AND version = ${expectedVersion}
      RETURNING ${answerColumns}`;
    return storedOf(rows[0]);
  }
}
