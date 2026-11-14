import {
  SIGN_IN_POLICY_NAME,
  type ThrottlePolicy,
} from '../domain/throttle-policy.js';

export const IDENTITY_CONFIG = Symbol('IDENTITY_CONFIG');

export interface IdentityConfig {
  jwtAccessSecret: string;
  jwtAccessTtlSeconds: number;
  passwordHash: { memoryKib: number; timeCost: number; parallelism: number };
  throttleKeySecret: string;
  signInThrottle: ThrottlePolicy;
}

/** Its message names the failed check, never a value. */
export class IdentityConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'IdentityConfigError';
  }
}

const MIN_SECRET_BYTES = 32;

function positiveInteger(
  env: Record<string, string | undefined>,
  name: string,
  fallback: number,
): number {
  const raw = env[name];
  if (raw === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(raw)) {
    throw new IdentityConfigError(`${name} must be a positive integer`);
  }
  return Number(raw);
}

function requiredSecret(
  env: Record<string, string | undefined>,
  name: string,
): string {
  const secret = env[name];
  if (secret === undefined || Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
    throw new IdentityConfigError(
      `${name} is required and must be at least ${MIN_SECRET_BYTES} bytes`,
    );
  }
  return secret;
}

function signInThrottle(
  env: Record<string, string | undefined>,
): ThrottlePolicy {
  const baseWaitSeconds = positiveInteger(env, 'SIGN_IN_BASE_WAIT_SECONDS', 30);
  const maxWaitSeconds = positiveInteger(env, 'SIGN_IN_MAX_WAIT_SECONDS', 900);
  const counterExpirySeconds = positiveInteger(
    env,
    'SIGN_IN_COUNTER_EXPIRY_SECONDS',
    900,
  );
  if (baseWaitSeconds > maxWaitSeconds) {
    throw new IdentityConfigError(
      'SIGN_IN_BASE_WAIT_SECONDS must not exceed SIGN_IN_MAX_WAIT_SECONDS',
    );
  }
  if (maxWaitSeconds > counterExpirySeconds) {
    throw new IdentityConfigError(
      'SIGN_IN_MAX_WAIT_SECONDS must not exceed SIGN_IN_COUNTER_EXPIRY_SECONDS',
    );
  }
  const shared = { baseWaitSeconds, maxWaitSeconds, counterExpirySeconds };
  return {
    name: SIGN_IN_POLICY_NAME,
    account: {
      freeFailures: positiveInteger(env, 'SIGN_IN_ACCOUNT_FREE_FAILURES', 5),
      ...shared,
    },
    client: {
      freeFailures: positiveInteger(env, 'SIGN_IN_CLIENT_FREE_FAILURES', 20),
      ...shared,
    },
  };
}

export function parseIdentityConfig(
  env: Record<string, string | undefined>,
): IdentityConfig {
  return {
    jwtAccessSecret: requiredSecret(env, 'JWT_ACCESS_SECRET'),
    jwtAccessTtlSeconds: positiveInteger(env, 'JWT_ACCESS_TTL_SECONDS', 900),
    passwordHash: {
      memoryKib: positiveInteger(env, 'PASSWORD_HASH_MEMORY_KIB', 19456),
      timeCost: positiveInteger(env, 'PASSWORD_HASH_TIME_COST', 2),
      parallelism: positiveInteger(env, 'PASSWORD_HASH_PARALLELISM', 1),
    },
    throttleKeySecret: requiredSecret(env, 'THROTTLE_KEY_SECRET'),
    signInThrottle: signInThrottle(env),
  };
}
