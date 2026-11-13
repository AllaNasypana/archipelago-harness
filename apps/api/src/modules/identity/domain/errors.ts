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
