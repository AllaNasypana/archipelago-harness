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
