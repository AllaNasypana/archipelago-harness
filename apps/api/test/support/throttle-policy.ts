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
