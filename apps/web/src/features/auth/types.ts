import type { z } from 'zod';
import type { Locale } from '@/features/i18n/server';
import type { SESSION_ENDED_CODES } from '@/lib/utils/session-ended';
import type { BffError } from '@/types/bff-error';
import type {
  EMAIL_VERIFIED_MESSAGE,
  GOOGLE_FLOW_ORIGINS,
  REGISTER_FIELDS,
  SIGNED_OUT_MESSAGE,
} from './constants';
import type {
  confirmPasswordResetBodySchema,
  confirmPasswordResetSchema,
} from './schemas/confirm-password-reset-schema';
import type { registerRequestSchema, registerSchema } from './schemas/register-schema';
import type {
  forgotPasswordSchema,
  passwordResetBodySchema,
} from './schemas/forgot-password-schema';
import type { signInSchema } from './schemas/sign-in-schema';
import type { tokenQuerySchema } from './schemas/token-query-schema';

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
export type DismissOutcome = 'dismissed' | 'session-ended' | 'failed';
export type SessionMessage = typeof SIGNED_OUT_MESSAGE | typeof EMAIL_VERIFIED_MESSAGE;

export type SessionEndedCode = (typeof SESSION_ENDED_CODES)[number];

/** Sign-in on Session Expired: where to go after success (`returnTo` may be absent). */
export type SignInRecovery = { returnTo: string | undefined };

/** Display data only: no token or credential reaches the client (web-patterns §5). */
export type VerifyViewer = { isSignedIn: boolean; isEmailVerified: boolean };
export type VerifyOutcome = 'verified' | 'expired' | 'invalid' | 'server_error';
export type VerifyEmailView =
  'ready' | 'verified' | 'already_verified' | 'expired' | 'invalid' | 'server_error';
export type VerifyEmailAction = 'verify' | 'retry' | 'continue' | 'login' | 'account';
export type TokenQuery = z.infer<typeof tokenQuerySchema>;

export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

/** The BFF request body after validation (AC-7). */
export type PasswordResetBody = z.infer<typeof passwordResetBodySchema>;

export type PasswordResetFailure =
  | { kind: 'rate_limited'; seconds: number | null }
  | { kind: 'validation_failed'; fieldErrors: { email?: string[] } }
  | { kind: 'unexpected' };

export type PasswordResetOutcome = { ok: true } | ({ ok: false } & PasswordResetFailure);

export type ConfirmPasswordResetValues = z.infer<typeof confirmPasswordResetSchema>;

/** The BFF request body after validation (AC-6). */
export type ConfirmPasswordResetBody = z.output<typeof confirmPasswordResetBodySchema>;

export type ConfirmPasswordResetFieldErrors = Partial<
  Record<'password' | 'passwordConfirmation', string[]>
>;

export type ConfirmPasswordResetFailure =
  | { kind: 'field_errors'; fieldErrors: ConfirmPasswordResetFieldErrors }
  | { kind: 'link_expired' }
  | { kind: 'link_invalid' }
  | { kind: 'unexpected' };

export type ConfirmPasswordResetLinkFailure = Extract<
  ConfirmPasswordResetFailure['kind'],
  'link_expired' | 'link_invalid'
>;

export type ConfirmPasswordResetOutcome =
  { ok: true } | ({ ok: false } & ConfirmPasswordResetFailure);

export type ConfirmPasswordResetParse =
  | { ok: true; data: ConfirmPasswordResetBody }
  | { ok: false; kind: 'link_invalid' }
  | { ok: false; kind: 'validation_failed'; error: BffError };

export type ResetPasswordView = 'form' | 'expired' | 'invalid';

export type LoginNoticeKind = 'password-updated' | 'signed-out';

export type GoogleFlowOrigin = (typeof GOOGLE_FLOW_ORIGINS)[number];
export type GoogleErrorKind = 'failed' | 'rate-limited';
export type GoogleFlowReason = 'expired' | 'replaced';

/** Where a Google flow started, and what the page needs back (reason and returnTo: Session Expired only). */
export type GoogleFlowContext = {
  from: GoogleFlowOrigin;
  locale: Locale;
  reason?: GoogleFlowReason;
  returnTo?: string;
};

/** The `GET /api/auth/google/start` query: built by `googleStartPath`, parsed by `googleStartQuerySchema`. */
export type GoogleStartQuery = GoogleFlowContext & { timeZone?: string };

/** The part of the stored flow row the callback destinations need: plain strings, narrowed there. */
export type GoogleFlowDestinationInput = {
  origin: string;
  locale: string;
  reason: string | null;
  returnTo: string | null;
};

/** The Google button's props: what the start route needs besides the browser's locale and time zone. */
export type GoogleSignInOrigin = Pick<GoogleFlowContext, 'from' | 'reason' | 'returnTo'>;
