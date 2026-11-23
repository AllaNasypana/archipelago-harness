import { createHmac, randomInt } from 'node:crypto';
import { db } from './identity-fixtures.js';

export const SIGN_IN_POLICY = 'sign_in';
export const VERIFICATION_RESEND_POLICY = 'verification_resend';
export const PASSWORD_RESET_POLICY = 'password_reset';

export interface CounterRow {
  id: string;
  failure_count: number;
  last_failure_at: Date;
  wait_until: Date;
  expires_at: Date;
}

/** The observer's own HMAC, independent of the adapter under test (same secret as the app). */
export function throttleKeyHash(value: string): string {
  const secret = process.env.THROTTLE_KEY_SECRET;
  if (!secret) throw new Error('THROTTLE_KEY_SECRET is not set for the tests');
  return createHmac('sha256', secret).update(value, 'utf8').digest('hex');
}

export async function counterRow(
  scope: 'account' | 'client',
  value: string,
  policy = SIGN_IN_POLICY,
): Promise<CounterRow | undefined> {
  const result = await db().query<CounterRow>(
    `SELECT id, failure_count, last_failure_at, wait_until, expires_at
       FROM app.throttle_counters WHERE policy = $1 AND scope = $2 AND key_hash = $3`,
    [policy, scope, throttleKeyHash(value)],
  );
  return result.rows[0];
}

export async function counterRowCount(): Promise<number> {
  const result = await db().query<{ n: string }>(
    'SELECT count(*) AS n FROM app.throttle_counters',
  );
  return Number(result.rows[0]!.n);
}

export interface InsertCounter {
  scope: 'account' | 'client';
  /** The raw value (normalized email or client key string); it is hashed here. */
  value: string;
  failureCount: number;
  lastFailureAt: Date;
  waitUntil: Date;
  expiresAt: Date;
  policy?: string;
}

/** Upserts, so a test can overwrite a row it (or a request) already created. */
export async function insertCounter(options: InsertCounter): Promise<void> {
  await db().query(
    `INSERT INTO app.throttle_counters
       (policy, scope, key_hash, failure_count, last_failure_at, wait_until, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (policy, scope, key_hash) DO UPDATE SET
       failure_count = EXCLUDED.failure_count, last_failure_at = EXCLUDED.last_failure_at,
       wait_until = EXCLUDED.wait_until, expires_at = EXCLUDED.expires_at`,
    [
      options.policy ?? SIGN_IN_POLICY,
      options.scope,
      throttleKeyHash(options.value),
      options.failureCount,
      options.lastFailureAt,
      options.waitUntil,
      options.expiresAt,
    ],
  );
}

/** Rows whose `expires_at` is `now` or earlier, under random keys. */
export async function insertExpiredCounters(
  n: number,
  now: Date,
  policy = SIGN_IN_POLICY,
): Promise<void> {
  await db().query(
    `INSERT INTO app.throttle_counters
       (policy, scope, key_hash, failure_count, last_failure_at, wait_until, expires_at)
     SELECT $1, 'account', md5(random()::text || g::text) || md5(g::text || random()::text),
            3, $2::timestamptz - interval '1 hour', $2::timestamptz - interval '1 hour', $2::timestamptz - interval '1 second'
       FROM generate_series(1, $3::int) g`,
    [policy, now, n],
  );
}

export function uniqueClientIp(): string {
  return `10.${randomInt(0, 256)}.${randomInt(0, 256)}.${randomInt(1, 255)}`;
}

/** A random `/64` prefix such as `2001:db8:1a2b:3c4d`. */
export function uniqueIpv6Prefix(): string {
  const hextet = () => randomInt(0x1000, 0x10000).toString(16);
  return `2001:db8:${hextet()}:${hextet()}`;
}
