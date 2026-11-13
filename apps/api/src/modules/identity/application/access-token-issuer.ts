export interface AccessTokenClaims {
  userId: string;
  sessionId: string;
  generation: number;
}

export interface IssuedAccessToken {
  token: string;
  expiresAt: Date;
}

// Port. Declaration only (US-01-01-api TEST_FIRST).
export abstract class AccessTokenIssuer {
  abstract issue(
    claims: AccessTokenClaims,
    now: Date,
  ): Promise<IssuedAccessToken>;
  /** `null` for any invalid, tampered, mis-signed or expired token. */
  abstract verify(token: string, now: Date): Promise<AccessTokenClaims | null>;
}
