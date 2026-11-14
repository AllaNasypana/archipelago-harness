export type ThrottleScope = 'account' | 'client';

export interface ScopePolicy {
  freeFailures: number;
  baseWaitSeconds: number;
  maxWaitSeconds: number;
  counterExpirySeconds: number;
}

export interface ThrottlePolicy {
  name: string;
  account: ScopePolicy;
  client: ScopePolicy;
}

export const SIGN_IN_POLICY_NAME = 'sign_in';
