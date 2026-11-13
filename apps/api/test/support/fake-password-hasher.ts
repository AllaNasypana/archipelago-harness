import { PasswordHasher } from '../../src/modules/identity/application/password-hasher.js';

/** Fast, deterministic hasher for tests that are not about Argon2. Records what it is asked. */
export class FakePasswordHasher extends PasswordHasher {
  readonly dummyHash = 'dummy$never-matches';
  readonly verifyCalls: { hash: string; password: string }[] = [];
  readonly hashCalls: string[] = [];
  needsRehashCalls = 0;
  rehashNeeded = false;
  /** Runs inside `verify`, before it answers (a password change that commits after the verify). */
  beforeVerifyResolves?: () => Promise<void>;

  /** Pass a shared call log to see where `verify` and `hash` sit relative to a transaction. */
  constructor(private readonly log: string[] = []) {
    super();
  }

  hash(password: string): Promise<string> {
    this.log.push('hash');
    this.hashCalls.push(password);
    return Promise.resolve(`fake$${password}`);
  }

  async verify(hash: string, password: string): Promise<boolean> {
    this.log.push('verify');
    this.verifyCalls.push({ hash, password });
    await this.beforeVerifyResolves?.();
    return hash === `fake$${password}`;
  }

  needsRehash(_hash: string): boolean {
    this.log.push('needsRehash');
    this.needsRehashCalls += 1;
    return this.rehashNeeded;
  }
}

/** Wraps any hasher (e.g. the real Argon2id adapter) and counts `verify` calls. */
export class CountingPasswordHasher extends PasswordHasher {
  verifyCalls = 0;

  constructor(private readonly inner: PasswordHasher) {
    super();
  }

  get dummyHash(): string {
    return this.inner.dummyHash;
  }

  hash(password: string): Promise<string> {
    return this.inner.hash(password);
  }

  verify(hash: string, password: string): Promise<boolean> {
    this.verifyCalls += 1;
    return this.inner.verify(hash, password);
  }

  needsRehash(hash: string): boolean {
    return this.inner.needsRehash(hash);
  }
}
