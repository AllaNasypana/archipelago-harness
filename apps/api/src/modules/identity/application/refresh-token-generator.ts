export interface GeneratedRefreshToken {
  token: string;
  hash: string;
}

// Port.
export abstract class RefreshTokenGenerator {
  abstract generate(): GeneratedRefreshToken;
  abstract hash(token: string): string;
}
