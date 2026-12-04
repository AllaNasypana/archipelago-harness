import {
  db,
  tableExists,
  trackUser,
  uniqueTestEmail,
  type UserRow,
} from './identity-fixtures.js';

export const REGISTRATION_POLICY = 'registration';
export const REGISTRATION_PASSWORD = 'Abcdef1!';

export interface RegistrationBody {
  fullName: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  acceptTerms: boolean;
  timeZone?: unknown;
  locale?: unknown;
}

/** A body that passes every rule, with a unique email. */
export function validRegistration(
  overrides: Partial<Record<keyof RegistrationBody, unknown>> = {},
): Record<string, unknown> {
  return {
    fullName: 'Ada Lovelace',
    email: uniqueTestEmail(),
    password: REGISTRATION_PASSWORD,
    passwordConfirmation: REGISTRATION_PASSWORD,
    acceptTerms: true,
    ...overrides,
  };
}

/** The user the code under test created for `email`; it is tracked, so `cleanIdentity()` removes it. */
export async function userByEmailNormalized(
  email: string,
): Promise<UserRow | undefined> {
  const result = await db().query<UserRow>(
    'SELECT * FROM app.users WHERE email_normalized = $1',
    [email.trim().toLowerCase()],
  );
  const user = result.rows[0];
  if (user) trackUser(user.id);
  return user;
}

export interface WorkspaceRow {
  id: string;
  kind: string;
  created_at: Date;
}

export interface MembershipRow {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
}

export async function workspacesOf(userId: string): Promise<WorkspaceRow[]> {
  if (!(await tableExists('workspaces'))) return [];
  const result = await db().query<WorkspaceRow>(
    `SELECT w.* FROM app.workspaces w
       JOIN app.memberships m ON m.workspace_id = w.id
      WHERE m.user_id = $1`,
    [userId],
  );
  return result.rows;
}

export async function membershipsOf(userId: string): Promise<MembershipRow[]> {
  if (!(await tableExists('memberships'))) return [];
  const result = await db().query<MembershipRow>(
    'SELECT * FROM app.memberships WHERE user_id = $1',
    [userId],
  );
  return result.rows;
}

export interface RegisteredEventRow {
  id: string;
  type: string;
  ids: Record<string, string>;
  locale: string;
  status: string;
}

export async function registeredEventsOf(
  userId: string,
): Promise<RegisteredEventRow[]> {
  const result = await db().query<RegisteredEventRow>(
    `SELECT id, type, ids, locale, status FROM app.outbox_events
      WHERE type = 'identity.user_registered' AND ids->>'userId' = $1`,
    [userId],
  );
  return result.rows;
}

export interface RowCounts {
  users: number;
  workspaces: number;
  memberships: number;
  outbox_events: number;
  auth_sessions: number;
  throttle_counters: number;
  external_identities: number;
  workspace_time_zones: number;
}

/**
 * Rows of the six tables a registration may write. The two new tables count 0 until the migration
 * exists (TEST_FIRST of US-01-03-api runs before it); `users` and `outbox_events` are counted
 * whole, so a test compares two counts taken around one request.
 */
export async function rowCounts(): Promise<RowCounts> {
  const count = async (table: keyof RowCounts): Promise<number> => {
    if (!(await tableExists(table))) return 0;
    const result = await db().query<{ n: string }>(
      `SELECT count(*) AS n FROM app.${table}`,
    );
    return Number(result.rows[0]!.n);
  };
  return {
    users: await count('users'),
    workspaces: await count('workspaces'),
    memberships: await count('memberships'),
    outbox_events: await count('outbox_events'),
    auth_sessions: await count('auth_sessions'),
    throttle_counters: await count('throttle_counters'),
    // 0 until the migration of US-01-16-api exists (`count` skips a missing table).
    external_identities: await count('external_identities'),
    // 0 until the migration of US-03-11-api exists.
    workspace_time_zones: await count('workspace_time_zones'),
  };
}

export interface TimeZoneRow {
  time_zone: string;
  effective_from_week: string;
}

/** The timezone history of one Workspace (week as `YYYY-MM-DD`); empty until the migration exists. */
export async function timeZoneRowsOf(
  workspaceId: string,
): Promise<TimeZoneRow[]> {
  if (!(await tableExists('workspace_time_zones'))) return [];
  const result = await db().query<TimeZoneRow>(
    `SELECT time_zone, to_char(effective_from_week, 'YYYY-MM-DD') AS effective_from_week
       FROM app.workspace_time_zones WHERE workspace_id = $1
      ORDER BY effective_from_week`,
    [workspaceId],
  );
  return result.rows;
}
