import type { z } from 'zod';
import type { SESSION_ENDED_CODES } from '@/lib/utils/session-ended';
import type { signInSchema } from './schemas/sign-in-schema';

export type SignInValues = z.infer<typeof signInSchema>;

export type SignInFailure =
  | { kind: 'invalid_credentials' }
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'validation_failed'; fieldErrors: Partial<Record<'email' | 'password', string[]>> }
  | { kind: 'unexpected' };

export type SignInOutcome = { ok: true } | ({ ok: false } & SignInFailure);

export type LogOutOutcome = 'signed-out' | 'failed';

export type SessionEndedCode = (typeof SESSION_ENDED_CODES)[number];

/** Sign-in on Session Expired: where to go after success (`returnTo` may be absent). */
export type SignInRecovery = { returnTo: string | undefined };
