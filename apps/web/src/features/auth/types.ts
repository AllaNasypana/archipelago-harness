import type { z } from 'zod';
import type { SESSION_ENDED_CODES } from '@/lib/utils/session-ended';
import type { REGISTER_FIELDS } from './constants';
import type { registerRequestSchema, registerSchema } from './schemas/register-schema';
import type {
  forgotPasswordSchema,
  passwordResetBodySchema,
} from './schemas/forgot-password-schema';
import type { signInSchema } from './schemas/sign-in-schema';
import type { verifyEmailQuerySchema } from './schemas/verify-email-query-schema';

export type SignInValues = z.infer<typeof signInSchema>;

/** What the form holds (`acceptTerms` starts `false`) and what a valid submit yields (`true`). */
export type RegisterFormInput = z.input<typeof registerSchema>;
export type RegisterValues = z.output<typeof registerSchema>;

export type RegisterField = (typeof REGISTER_FIELDS)[number];

/** The BFF request body after validation (AC-2, AC-4). */
export type RegisterRequest = z.output<typeof registerRequestSchema>;

export type RegisterFieldErrors = Partial<Record<RegisterField, string[]>>;

export type PasswordChecks = {
  length: boolean;
  uppercase: boolean;
  lowercase: boolean;
  digit: boolean;
  special: boolean;
};

export type RegisterFailure =
  | { kind: 'field_errors'; fieldErrors: RegisterFieldErrors }
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'session_not_established' }
  | { kind: 'unexpected' };

export type RegisterOutcome = { ok: true } | ({ ok: false } & RegisterFailure);

export type SignInFailure =
  | { kind: 'invalid_credentials' }
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'validation_failed'; fieldErrors: Partial<Record<'email' | 'password', string[]>> }
  | { kind: 'unexpected' };

export type SignInOutcome = { ok: true } | ({ ok: false } & SignInFailure);

export type ResendOutcome =
  | { kind: 'sent' }
  | { kind: 'already_verified' }
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'session_ended' }
  | { kind: 'unexpected' };

export type LogOutOutcome = 'signed-out' | 'failed';

export type SessionEndedCode = (typeof SESSION_ENDED_CODES)[number];

/** Sign-in on Session Expired: where to go after success (`returnTo` may be absent). */
export type SignInRecovery = { returnTo: string | undefined };

/** Display data only: no token or credential reaches the client (web-patterns §5). */
export type VerifyViewer = { isSignedIn: boolean; isEmailVerified: boolean };
export type VerifyOutcome = 'verified' | 'expired' | 'invalid' | 'server_error';
export type VerifyEmailView =
  'ready' | 'verified' | 'already_verified' | 'expired' | 'invalid' | 'server_error';
export type VerifyEmailAction = 'verify' | 'retry' | 'continue' | 'login' | 'account';
export type VerifyEmailQuery = z.infer<typeof verifyEmailQuerySchema>;

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

/** The BFF request body after validation (AC-7). */
export type PasswordResetBody = z.infer<typeof passwordResetBodySchema>;

export type PasswordResetFailure =
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'validation_failed'; fieldErrors: { email?: string[] } }
  | { kind: 'unexpected' };

export type PasswordResetOutcome = { ok: true } | ({ ok: false } & PasswordResetFailure);
