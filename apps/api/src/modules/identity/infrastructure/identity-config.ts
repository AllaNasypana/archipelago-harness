export const IDENTITY_CONFIG = Symbol('IDENTITY_CONFIG');

export interface IdentityConfig {
  jwtAccessSecret: string;
  jwtAccessTtlSeconds: number;
  passwordHash: { memoryKib: number; timeCost: number; parallelism: number };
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

export function parseIdentityConfig(
  env: Record<string, string | undefined>,
): IdentityConfig {
  const secret = env.JWT_ACCESS_SECRET;
  if (secret === undefined || Buffer.byteLength(secret) < MIN_SECRET_BYTES) {
    throw new IdentityConfigError(
      `JWT_ACCESS_SECRET is required and must be at least ${MIN_SECRET_BYTES} bytes`,
    );
  }
  return {
    jwtAccessSecret: secret,
    jwtAccessTtlSeconds: positiveInteger(env, 'JWT_ACCESS_TTL_SECONDS', 900),
    passwordHash: {
      memoryKib: positiveInteger(env, 'PASSWORD_HASH_MEMORY_KIB', 19456),
      timeCost: positiveInteger(env, 'PASSWORD_HASH_TIME_COST', 2),
      parallelism: positiveInteger(env, 'PASSWORD_HASH_PARALLELISM', 1),
    },
  };
}
