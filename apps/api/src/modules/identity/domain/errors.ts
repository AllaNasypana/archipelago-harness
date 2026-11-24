// Declarations only (US-01-01-api TEST_FIRST); IMPLEMENTATION may keep them as they are.
export class InvalidCredentialsError extends Error {
  readonly code = 'invalid_credentials';

  constructor() {
    super('Invalid credentials');
    this.name = 'InvalidCredentialsError';
  }
}

export class SessionInvalidError extends Error {
  readonly code = 'session_invalid';

  constructor() {
    super('Session invalid');
    this.name = 'SessionInvalidError';
  }
}

export class SessionExpiredError extends Error {
  readonly code = 'session_expired';

  constructor() {
    super('Session expired');
    this.name = 'SessionExpiredError';
  }
}

export class ThrottledError extends Error {
  readonly code = 'rate_limited';

  constructor(
    readonly scope: 'account' | 'client',
    readonly failureCount: number,
    readonly retryAfterSeconds: number,
  ) {
    super('Throttled');
    this.name = 'ThrottledError';
  }
}

export class EmailAlreadyRegisteredError extends Error {
  readonly code = 'email_already_registered';

  constructor() {
    super('Email already registered');
    this.name = 'EmailAlreadyRegisteredError';
  }
}

export class VerificationLinkExpiredError extends Error {
  readonly code = 'verification_link_expired';

  constructor() {
    super('Verification link expired');
    this.name = 'VerificationLinkExpiredError';
  }
}

export class VerificationLinkInvalidError extends Error {
  readonly code = 'verification_link_invalid';

  constructor() {
    super('Verification link invalid');
    this.name = 'VerificationLinkInvalidError';
  }
}

export class PasswordResetLinkExpiredError extends Error {
  readonly code = 'password_reset_link_expired';

  constructor() {
    super('Password reset link expired');
    this.name = 'PasswordResetLinkExpiredError';
  }
}

export class PasswordResetLinkInvalidError extends Error {
  readonly code = 'password_reset_link_invalid';

  constructor() {
    super('Password reset link invalid');
    this.name = 'PasswordResetLinkInvalidError';
  }
}

export class EmailAlreadyVerifiedError extends Error {
  readonly code = 'email_already_verified';

  constructor() {
    super('Email already verified');
    this.name = 'EmailAlreadyVerifiedError';
  }
}

export class VerificationEmailCooldownError extends Error {
  readonly code = 'rate_limited';

  constructor(readonly retryAfterSeconds: number) {
    super('Verification email cooldown');
    this.name = 'VerificationEmailCooldownError';
  }
}

export class PasswordResetCooldownError extends Error {
  readonly code = 'rate_limited';

  constructor(readonly retryAfterSeconds: number) {
    super('Password reset cooldown');
    this.name = 'PasswordResetCooldownError';
  }
}

/** Why a Google sign-in was refused; used for the log line only, never in the response (US-01-16-api). */
export type GoogleSignInFailureReason =
  | 'exchange_failed'
  | 'id_token_invalid'
  | 'nonce_mismatch'
  | 'email_unverified'
  | 'email_unusable'
  | 'account_exists'
  | 'already_linked';

export class GoogleSignInFailedError extends Error {
  readonly code = 'google_sign_in_failed';

  constructor(readonly reason: GoogleSignInFailureReason) {
    super('Google sign-in failed');
    this.name = 'GoogleSignInFailedError';
  }
}
