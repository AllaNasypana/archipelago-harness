// Port (ADR-009). Declaration only (US-01-01-api TEST_FIRST).
export abstract class PasswordHasher {
  abstract readonly dummyHash: string;
  abstract hash(password: string): Promise<string>;
  abstract verify(hash: string, password: string): Promise<boolean>;
  abstract needsRehash(hash: string): boolean;
}
