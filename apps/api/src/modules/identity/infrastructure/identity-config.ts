import { RESEND_COOLDOWN_SECONDS } from '../domain/verification-resend.js';
import {
  GOOGLE_SIGN_IN_POLICY_NAME,
  PASSWORD_RESET_POLICY_NAME,
  REGISTRATION_POLICY_NAME,
  SIGN_IN_POLICY_NAME,
  VERIFICATION_RESEND_POLICY_NAME,
  type ThrottlePolicy,
} from '../domain/throttle-policy.js';

export const IDENTITY_CONFIG = Symbol('IDENTITY_CONFIG');

export interface IdentityConfig {
  jwtAccessSecret: string;
  jwtAccessTtlSeconds: number;
  passwordHash: { memoryKib: number; timeCost: number; parallelism: number };
  throttleKeySecret: string;
  /** Origin of every emailed link (D-01-29). */
  webBaseUrl: string;
  signInThrottle: ThrottlePolicy & Required<Pick<ThrottlePolicy, 'account'>>;
  registrationThrottle: ThrottlePolicy;
  verificationResendThrottle: ThrottlePolicy &
    Required<Pick<ThrottlePolicy, 'account'>>;
  passwordResetThrottle: ThrottlePolicy &
    Required<Pick<ThrottlePolicy, 'account'>>;
  /** Google OAuth client; `redirectUri` is sent to Google exactly as configured (ADR-002 §2). */
  google: { clientId: string; clientSecret: string; redirectUri: string };
  googleSignInThrottle: ThrottlePolicy;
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

/** Shared wait settings of one policy: `<prefix>_BASE_WAIT_SECONDS` ≤ `_MAX_WAIT_SECONDS` ≤ `_COUNTER_EXPIRY_SECONDS`. */
function throttleWaits(
  env: Record<string, string | undefined>,
  prefix: string,
  defaults = { base: 30, max: 900, expiry: 900 },
) {
  const baseWaitSeconds = positiveInteger(
    env,
    `${prefix}_BASE_WAIT_SECONDS`,
    defaults.base,
  );
  const maxWaitSeconds = positiveInteger(
    env,
    `${prefix}_MAX_WAIT_SECONDS`,
    defaults.max,
  );
  const counterExpirySeconds = positiveInteger(
    env,
    `${prefix}_COUNTER_EXPIRY_SECONDS`,
    defaults.expiry,
  );
  if (baseWaitSeconds > maxWaitSeconds) {
    throw new IdentityConfigError(
      `${prefix}_BASE_WAIT_SECONDS must not exceed ${prefix}_MAX_WAIT_SECONDS`,
    );
  }
  if (maxWaitSeconds > counterExpirySeconds) {
    throw new IdentityConfigError(
      `${prefix}_MAX_WAIT_SECONDS must not exceed ${prefix}_COUNTER_EXPIRY_SECONDS`,
    );
  }
  return { baseWaitSeconds, maxWaitSeconds, counterExpirySeconds };
}

function signInThrottle(
  env: Record<string, string | undefined>,
): IdentityConfig['signInThrottle'] {
  const waits = throttleWaits(env, 'SIGN_IN');
  return {
    name: SIGN_IN_POLICY_NAME,
    account: {
      freeFailures: positiveInteger(env, 'SIGN_IN_ACCOUNT_FREE_FAILURES', 5),
      ...waits,
    },
    client: {
      freeFailures: positiveInteger(env, 'SIGN_IN_CLIENT_FREE_FAILURES', 20),
      ...waits,
    },
  };
}

/** Client scope only (C6): a constant account key would serialize every registration on one row. */
function registrationThrottle(
  env: Record<string, string | undefined>,
): ThrottlePolicy {
  const waits = throttleWaits(env, 'REGISTRATION');
  return {
    name: REGISTRATION_POLICY_NAME,
    client: {
      freeFailures: positiveInteger(
        env,
        'REGISTRATION_CLIENT_FREE_FAILURES',
        10,
      ),
      ...waits,
    },
  };
}

/** Every accepted resend counts and is never cleared (D-01-32); the waits start at 15 minutes. */
function verificationResendThrottle(
  env: Record<string, string | undefined>,
): IdentityConfig['verificationResendThrottle'] {
  const waits = throttleWaits(env, 'RESEND', {
    base: 900,
    max: 3600,
    expiry: 3600,
  });
  return {
    name: VERIFICATION_RESEND_POLICY_NAME,
    account: {
      freeFailures: positiveInteger(env, 'RESEND_ACCOUNT_FREE_FAILURES', 5),
      ...waits,
    },
    client: {
      freeFailures: positiveInteger(env, 'RESEND_CLIENT_FREE_FAILURES', 20),
      ...waits,
    },
  };
}

/**
 * Every accepted request counts and is never cleared; the account counter doubles as the 60 s
 * cooldown (D-01-33), so it must outlive it.
 */
function passwordResetThrottle(
  env: Record<string, string | undefined>,
): IdentityConfig['passwordResetThrottle'] {
  const waits = throttleWaits(env, 'RESET', {
    base: 900,
    max: 3600,
    expiry: 3600,
  });
  if (waits.counterExpirySeconds < RESEND_COOLDOWN_SECONDS) {
    throw new IdentityConfigError(
      `RESET_COUNTER_EXPIRY_SECONDS must be at least ${RESEND_COOLDOWN_SECONDS} (password reset cooldown)`,
    );
  }
  return {
    name: PASSWORD_RESET_POLICY_NAME,
    account: {
      freeFailures: positiveInteger(env, 'RESET_ACCOUNT_FREE_FAILURES', 5),
      ...waits,
    },
    client: {
      freeFailures: positiveInteger(env, 'RESET_CLIENT_FREE_FAILURES', 20),
      ...waits,
    },
  };
}

/** Client scope only, like registration: the endpoint has no account before it knows the `sub`. */
function googleSignInThrottle(
  env: Record<string, string | undefined>,
): ThrottlePolicy {
  return {
    name: GOOGLE_SIGN_IN_POLICY_NAME,
    client: {
      freeFailures: positiveInteger(
        env,
        'GOOGLE_SIGN_IN_CLIENT_FREE_FAILURES',
        10,
      ),
      ...throttleWaits(env, 'GOOGLE_SIGN_IN'),
    },
  };
}

function requiredValue(
  env: Record<string, string | undefined>,
  name: string,
): string {
  const value = env[name];
  if (!value) throw new IdentityConfigError(`${name} is missing`);
  return value;
}

/** The raw string is kept: Google compares `redirect_uri` byte for byte. */
function googleRedirectUri(env: Record<string, string | undefined>): string {
  const raw = requiredValue(env, 'GOOGLE_REDIRECT_URI');
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new IdentityConfigError('GOOGLE_REDIRECT_URI is not a valid URL');
  }
  const secure =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost');
  if (!secure) {
    throw new IdentityConfigError(
      'GOOGLE_REDIRECT_URI must use https (http only for localhost)',
    );
  }
  if (url.username || url.password || url.hash || raw.includes('#')) {
    throw new IdentityConfigError(
      'GOOGLE_REDIRECT_URI must not contain credentials or a fragment',
    );
  }
  return raw;
}

function webBaseUrl(env: Record<string, string | undefined>): string {
  const raw = env.WEB_BASE_URL;
  if (!raw) throw new IdentityConfigError('WEB_BASE_URL is missing');
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new IdentityConfigError('WEB_BASE_URL is not a valid URL');
  }
  const secure =
    url.protocol === 'https:' ||
    (url.protocol === 'http:' && url.hostname === 'localhost');
  if (!secure) {
    throw new IdentityConfigError(
      'WEB_BASE_URL must use https (http only for localhost)',
    );
  }
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  ) {
    throw new IdentityConfigError(
      'WEB_BASE_URL must be an origin without path, query, fragment or credentials',
    );
  }
  return url.origin;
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
    webBaseUrl: webBaseUrl(env),
    signInThrottle: signInThrottle(env),
    registrationThrottle: registrationThrottle(env),
    verificationResendThrottle: verificationResendThrottle(env),
    passwordResetThrottle: passwordResetThrottle(env),
    google: {
      clientId: requiredValue(env, 'GOOGLE_CLIENT_ID'),
      clientSecret: requiredValue(env, 'GOOGLE_CLIENT_SECRET'),
      redirectUri: googleRedirectUri(env),
    },
    googleSignInThrottle: googleSignInThrottle(env),
  };
}
