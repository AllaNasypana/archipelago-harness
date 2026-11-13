export interface GeneratedRefreshToken {
  token: string;
  hash: string;
}

// Port. Declaration only (US-01-01-api TEST_FIRST).
export abstract class RefreshTokenGenerator {
  abstract generate(): GeneratedRefreshToken;
}
