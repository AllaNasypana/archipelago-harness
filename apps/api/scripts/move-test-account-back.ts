// Gives a local test account past weeks with data (US-00-41-api): moves everything the account did
// back by whole weeks. Run by Node directly, so it imports packages only. See apps/api/README.md.
import { config } from 'dotenv';
import pg from 'pg';
import type { ClientBase } from 'pg';

/** The tables that are moved, with their calendar dates and their instants (D-08-04). */
export const MOVED_COLUMNS = {
  workspace_time_zones: { dates: ['effective_from_week'], instants: [] },
  weeks: { dates: ['week_start'], instants: [] },
  weekly_plans: { dates: ['week_start'], instants: ['created_at'] },
  weekly_plan_versions: { dates: [], instants: ['confirmed_at'] },
  reflection_answers: { dates: ['week_start'], instants: [] },
  contributions: { dates: ['date'], instants: ['created_at', 'updated_at'] },
  projects: {
    dates: [],
    instants: ['created_at', 'archived_at', 'updated_at'],
  },
  goals: { dates: [], instants: ['created_at', 'archived_at', 'updated_at'] },
  goal_transitions: { dates: [], instants: ['occurred_at', 'created_at'] },
  goal_progress_events: { dates: [], instants: ['occurred_at'] },
} as const satisfies Record<
  string,
  { dates: readonly string[]; instants: readonly string[] }
>;

/**
 * The other tables with `workspace_id`, which stay: no week is read from them, or, as
 * `reflection_goals`, they have rows only for a finalized week, and such an account is refused.
 */
export const TABLES_WITHOUT_WEEK: readonly string[] = [
  'memberships',
  'weekly_plan_version_goals',
  'weekly_plan_goal_positions',
  'reflection_goals',
];

export interface MoveResult {
  firstWeekStart: string;
  moved: {
    projects: number;
    goals: number;
    goalTransitions: number;
    progressEvents: number;
    contributions: number;
    plans: number;
    planVersions: number;
  };
}

/** A refused run: the message is the whole text the operator sees. */
export class MoveRefusal extends Error {}

interface Move {
  workspaceId: string;
  weeks: number;
  timeZone: string;
}

/**
 * Moves the listed columns of one table, or of one row of it, and returns the number of rows. A
 * date goes back 7 days per week; an instant keeps its local date and time in the timezone.
 */
async function shift(
  client: ClientBase,
  table: keyof typeof MOVED_COLUMNS,
  { workspaceId, weeks, timeZone }: Move,
  id?: string,
): Promise<number> {
  const { dates, instants } = MOVED_COLUMNS[table];
  const values: unknown[] = [workspaceId, weeks];
  const zone = instants.length > 0 ? `$${values.push(timeZone)}` : '';
  const row = id === undefined ? '' : ` AND id = $${values.push(id)}`;
  const assignments = [
    ...dates.map((column) => `"${column}" = "${column}" - 7 * $2::int`),
    ...instants.map(
      (column) =>
        `"${column}" = ("${column}" AT TIME ZONE ${zone} - make_interval(weeks => $2::int))
           AT TIME ZONE ${zone}`,
    ),
  ];
  const result = await client.query(
    `UPDATE app.${table} SET ${assignments.join(', ')} WHERE workspace_id = $1${row}`,
    values,
  );
  return result.rowCount ?? 0;
}

/** The only way past the append-only trigger (D-08-08); the transaction restores it on failure. */
async function shiftProgressEvents(
  client: ClientBase,
  move: Move,
): Promise<number> {
  const events = await client.query(
    'SELECT 1 FROM app.goal_progress_events WHERE workspace_id = $1 LIMIT 1',
    [move.workspaceId],
  );
  // No ALTER without Events: it would make the progress writes of every account wait.
  if (events.rowCount === 0) return 0;

  const trigger = 'goal_progress_events_refuse_row_change';
  // Pending deferred revision triggers would block the ALTER TABLE (D-05-20).
  await client.query('SET CONSTRAINTS ALL IMMEDIATE');
  await client.query(
    `ALTER TABLE app.goal_progress_events DISABLE TRIGGER ${trigger}`,
  );
  const moved = await shift(client, 'goal_progress_events', move);
  await client.query(
    `ALTER TABLE app.goal_progress_events ENABLE TRIGGER ${trigger}`,
  );
  return moved;
}

async function moveInTransaction(
  client: ClientBase,
  email: string,
  weeks: number,
  now: Date,
): Promise<MoveResult> {
  await client.query("SET LOCAL lock_timeout = '2s'");

  // The one-line rule of `normalizeEmail` (identity domain), which Node cannot import from here.
  const account = await client.query<{ workspaceId: string }>(
    `SELECT m.workspace_id AS "workspaceId"
       FROM app.users u JOIN app.memberships m ON m.user_id = u.id
      WHERE u.email_normalized = $1`,
    [email.trim().toLowerCase()],
  );
  const workspaceId = account.rows[0]?.workspaceId;
  if (workspaceId === undefined)
    throw new MoveRefusal('no account has this email');

  // Week rows first (ADR-014), then the timezone entry, which makes runs of one account queue up.
  const lockWeeks = () =>
    client.query<{ id: string; finalized: boolean }>(
      `SELECT id, finalized_at IS NOT NULL AS finalized FROM app.weeks
        WHERE workspace_id = $1 ORDER BY week_start FOR UPDATE`,
      [workspaceId],
    );
  await lockWeeks();
  const entry = await client.query<{
    timeZone: string;
    firstWeekStart: string;
  }>(
    `SELECT time_zone AS "timeZone",
            to_char(effective_from_week - 7 * $2::int, 'YYYY-MM-DD') AS "firstWeekStart"
       FROM app.workspace_time_zones WHERE workspace_id = $1
      ORDER BY effective_from_week FOR UPDATE`,
    [workspaceId, weeks],
  );
  const { timeZone, firstWeekStart } = entry.rows[0]!;
  for (const table of ['projects', 'goals']) {
    await client.query(
      `SELECT 1 FROM app.${table} WHERE workspace_id = $1 ORDER BY id FOR UPDATE`,
      [workspaceId],
    );
  }

  // Read again: a write that held a Project or Goal has committed by now.
  const weekRows = (await lockWeeks()).rows;
  const plans = await client.query<{ id: string; ahead: boolean }>(
    `SELECT id, week_start - 7 * $2::int >= date_trunc('week', $3::timestamptz AT TIME ZONE $4)::date
              AS ahead
       FROM app.weekly_plans WHERE workspace_id = $1 ORDER BY week_start`,
    [workspaceId, weeks, now, timeZone],
  );
  const answers = await client.query<{ id: string }>(
    'SELECT id FROM app.reflection_answers WHERE workspace_id = $1 ORDER BY week_start',
    [workspaceId],
  );
  if (weekRows.some((week) => week.finalized)) {
    throw new MoveRefusal('the account has a finalized week');
  }
  if (plans.rows.some((plan) => plan.ahead)) {
    throw new MoveRefusal(
      'the account would keep a plan in the current or a later week',
    );
  }

  const move: Move = { workspaceId, weeks, timeZone };
  await shift(client, 'workspace_time_zones', move);
  // One row at a time, oldest first: a single UPDATE can collide with the unique week.
  for (const week of weekRows) await shift(client, 'weeks', move, week.id);
  for (const plan of plans.rows)
    await shift(client, 'weekly_plans', move, plan.id);
  for (const row of answers.rows)
    await shift(client, 'reflection_answers', move, row.id);
  const planVersions = await shift(client, 'weekly_plan_versions', move);
  const contributions = await shift(client, 'contributions', move);
  const projects = await shift(client, 'projects', move);
  const goals = await shift(client, 'goals', move);
  const goalTransitions = await shift(client, 'goal_transitions', move);
  // Last, so that the table lock of the ALTER is held as briefly as possible.
  const progressEvents = await shiftProgressEvents(client, move);

  return {
    firstWeekStart,
    moved: {
      projects,
      goals,
      goalTransitions,
      progressEvents,
      contributions,
      plans: plans.rows.length,
      planVersions,
    },
  };
}

/** Moves the account back in one transaction: everything or nothing. */
export async function moveAccountBack(
  client: ClientBase,
  email: string,
  weeks: number,
  now: Date,
): Promise<MoveResult> {
  await client.query('BEGIN ISOLATION LEVEL READ COMMITTED');
  try {
    const result = await moveInTransaction(client, email, weeks, now);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    // A failed ROLLBACK (lost connection) must not replace the first error.
    await client.query('ROLLBACK').catch(() => undefined);
    throw error;
  }
}

/** A client for a local database only, judged by what `pg` resolved, before it connects. */
function localClient(): pg.Client {
  if (process.env.NODE_ENV === 'production') {
    throw new MoveRefusal('NODE_ENV must not be production');
  }
  const invalidUrl = 'DATABASE_URL is missing or not a valid URL';
  const url = process.env.DATABASE_URL;
  if (!url || !URL.canParse(url)) throw new MoveRefusal(invalidUrl);
  let client: pg.Client;
  try {
    client = new pg.Client({ connectionString: url });
  } catch {
    // For example a malformed percent-escape; the driver's error may quote the URL.
    throw new MoveRefusal(invalidUrl);
  }
  if (!['localhost', '127.0.0.1', '::1'].includes(client.host)) {
    throw new MoveRefusal('the database host must be loopback');
  }
  if (!['archipelago', 'archipelago_test'].includes(client.database ?? '')) {
    throw new MoveRefusal(
      'the database must be archipelago or archipelago_test',
    );
  }
  return client;
}

function parseArguments(args: readonly string[]): {
  email: string;
  weeks: number;
} {
  const [email = '', weeks = ''] = args;
  if (
    args.length !== 2 ||
    !email.trim() ||
    !/^[1-9]\d?$/.test(weeks) ||
    Number(weeks) > 52
  ) {
    throw new MoveRefusal(
      'usage: <email> <weeks>, weeks a whole number from 1 to 52',
    );
  }
  return { email, weeks: Number(weeks) };
}

/** Class and code only: a driver message can hold the URL or the email (ADR-007). */
function failureText(error: unknown): string {
  const { constructor, code } = error as Error & { code?: unknown };
  const safeCode =
    typeof code === 'string' && /^[A-Z0-9_]+$/.test(code) ? code : 'UNKNOWN';
  return `the move failed (${constructor.name}, ${safeCode})`;
}

async function run(args: readonly string[]): Promise<MoveResult> {
  const client = localClient();
  const { email, weeks } = parseArguments(args);
  // Without a listener a connection lost between queries crashes with the driver's message.
  client.on('error', () => undefined);
  try {
    await client.connect();
    return await moveAccountBack(client, email, weeks, new Date());
  } finally {
    // A failure to close changes neither a committed move nor the first error.
    await client.end().catch(() => undefined);
  }
}

/** The whole command but for the streams: the one line to print and the exit code. */
export async function runCommand(
  args: readonly string[],
): Promise<{ exitCode: 0 | 1; line: string }> {
  try {
    return { exitCode: 0, line: JSON.stringify(await run(args)) };
  } catch (error) {
    const line =
      error instanceof MoveRefusal ? error.message : failureText(error);
    return { exitCode: 1, line };
  }
}

// Only when Node was started with this file: a test imports it.
if (process.argv[1] === import.meta.filename) {
  config({ quiet: true });
  const { exitCode, line } = await runCommand(process.argv.slice(2));
  (exitCode === 0 ? process.stdout : process.stderr).write(`${line}\n`);
  process.exitCode = exitCode;
}
