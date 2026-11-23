import type {
  ScopePolicy,
  ThrottlePolicy,
} from '../../src/modules/identity/domain/throttle-policy.js';

const shared = {
  baseWaitSeconds: 30,
  maxWaitSeconds: 900,
  counterExpirySeconds: 900,
};

export const ACCOUNT_POLICY: ScopePolicy = { freeFailures: 5, ...shared };
export const CLIENT_POLICY: ScopePolicy = { freeFailures: 20, ...shared };

/** The sign-in policy with the defaults of the spec (Domain rules). */
export const SIGN_IN_TEST_POLICY: ThrottlePolicy = {
  name: 'sign_in',
  account: ACCOUNT_POLICY,
  client: CLIENT_POLICY,
};

export const REGISTRATION_CLIENT_POLICY: ScopePolicy = {
  freeFailures: 10,
  ...shared,
};

/**
 * The registration policy of the spec (client scope only, C6). The cast stands in for the
 * optional `account` of `ThrottlePolicy`, which IMPLEMENTATION adds (plan #9).
 */
export const REGISTRATION_TEST_POLICY = {
  name: 'registration',
  client: REGISTRATION_CLIENT_POLICY,
} as unknown as ThrottlePolicy;

/** A `reserve` keys argument with the client key only (the type requires both until plan #12). */
export const clientKeysOnly = (client: string) =>
  ({ client }) as unknown as { account: string; client: string };

/** The `verification_resend` policy with the defaults of US-01-14-api: 5 / 20 free, 900 s base, 3600 s cap and expiry. */
export const VERIFICATION_RESEND_TEST_POLICY: ThrottlePolicy = {
  name: 'verification_resend',
  account: {
    freeFailures: 5,
    baseWaitSeconds: 900,
    maxWaitSeconds: 3600,
    counterExpirySeconds: 3600,
  },
  client: {
    freeFailures: 20,
    baseWaitSeconds: 900,
    maxWaitSeconds: 3600,
    counterExpirySeconds: 3600,
  },
};

/** The `password_reset` policy with the defaults of US-01-09-api: 5 / 20 free, 900 s base, 3600 s cap and expiry. */
export const PASSWORD_RESET_TEST_POLICY: ThrottlePolicy = {
  name: 'password_reset',
  account: {
    freeFailures: 5,
    baseWaitSeconds: 900,
    maxWaitSeconds: 3600,
    counterExpirySeconds: 3600,
  },
  client: {
    freeFailures: 20,
    baseWaitSeconds: 900,
    maxWaitSeconds: 3600,
    counterExpirySeconds: 3600,
  },
};

/** The `google_sign_in` policy of US-01-16-api: client scope only, 10 free failures, 30 s base, 900 s cap and expiry. */
export const GOOGLE_SIGN_IN_TEST_POLICY: ThrottlePolicy = {
  name: 'google_sign_in',
  client: REGISTRATION_CLIENT_POLICY,
};
