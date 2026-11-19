export type ThrottleScope = 'account' | 'client';

export interface ScopePolicy {
  freeFailures: number;
  baseWaitSeconds: number;
  maxWaitSeconds: number;
  counterExpirySeconds: number;
}

export interface ThrottlePolicy {
  name: string;
  /** Absent for a policy that throttles the client only (registration, C6). */
  account?: ScopePolicy;
  client: ScopePolicy;
}

export const SIGN_IN_POLICY_NAME = 'sign_in';
export const REGISTRATION_POLICY_NAME = 'registration';

/** The scopes a policy declares, `account` first: the lock order of api-patterns §9. */
export function scopesOf(policy: ThrottlePolicy): ThrottleScope[] {
  return policy.account ? ['account', 'client'] : ['client'];
}
