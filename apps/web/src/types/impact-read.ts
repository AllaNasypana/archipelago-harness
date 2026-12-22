/** What a confirmation's impact read answers; the failure is a value, never a rejection. */
export type ImpactReadOutcome<T> =
  { kind: 'impact'; impact: T } | { kind: 'session_ended' } | { kind: 'failed' };

export type ImpactReadState = 'loading' | 'failed' | 'ready';
