import {
  type TransactionContext,
  UnitOfWork,
} from '../../src/common/unit-of-work.js';
import {
  AccessTokenIssuer,
  type AccessTokenClaims,
  type IssuedAccessToken,
} from '../../src/modules/identity/application/access-token-issuer.js';
import {
  AccountRepository,
  type AccountCredentials,
  type AccountProfile,
  type AdvanceSessionGeneration,
  type NewUser,
} from '../../src/modules/identity/application/account-repository.js';
import {
  AttemptCounterRepository,
  type CounterKey,
  type StoredCounter,
} from '../../src/modules/identity/application/attempt-counter-repository.js';
import { ThrottleKeyHasher } from '../../src/modules/identity/application/throttle-key-hasher.js';
import type { CounterState } from '../../src/modules/identity/domain/attempt-counter.js';
import {
  RefreshTokenGenerator,
  type GeneratedRefreshToken,
} from '../../src/modules/identity/application/refresh-token-generator.js';
import {
  SessionRepository,
  type NewSession,
  type RevokeSession,
  type RotateRefreshToken,
  type SessionSnapshot,
} from '../../src/modules/identity/application/session-repository.js';

/** Names of port calls in the order they happened; `uow.begin` / `uow.commit` bracket a transaction. */
export type CallLog = string[];

export class PassThroughUnitOfWork extends UnitOfWork {
  constructor(private readonly log: CallLog) {
    super();
  }

  async run<T>(work: (tx: TransactionContext) => Promise<T>): Promise<T> {
    this.log.push('uow.begin');
    const result = await work({ kind: 'transaction' });
    this.log.push('uow.commit');
    return result;
  }
}

export class FakeAccountRepository extends AccountRepository {
  readonly lookups: string[] = [];
  readonly advances: AdvanceSessionGeneration[] = [];
  /** What `advanceSessionGeneration` answers; `null` simulates a hash that changed (F11). */
  nextGeneration: number | null = 5;
  readonly profileLookups: string[] = [];
  profiles: Record<string, AccountProfile> = {};
  readonly inserted: { user: NewUser; tx: TransactionContext }[] = [];
  /** What `insertUser` rejects with, when set (e.g. `EmailAlreadyRegisteredError`). */
  insertFailure: Error | null = null;

  constructor(
    private readonly log: CallLog,
    private readonly credentials: Record<string, AccountCredentials> = {},
  ) {
    super();
  }

  insertUser(user: NewUser, tx: TransactionContext): Promise<string> {
    this.log.push('insertUser');
    this.inserted.push({ user, tx });
    if (this.insertFailure) return Promise.reject(this.insertFailure);
    return Promise.resolve('user-1');
  }

  findCredentials(emailNormalized: string): Promise<AccountCredentials | null> {
    this.log.push('findCredentials');
    this.lookups.push(emailNormalized);
    return Promise.resolve(this.credentials[emailNormalized] ?? null);
  }

  findAccount(userId: string): Promise<AccountProfile | null> {
    this.log.push('findAccount');
    this.profileLookups.push(userId);
    return Promise.resolve(this.profiles[userId] ?? null);
  }

  advanceSessionGeneration(
    command: AdvanceSessionGeneration,
  ): Promise<number | null> {
    this.log.push('advance');
    this.advances.push(command);
    return Promise.resolve(this.nextGeneration);
  }
}

export class FakeSessionRepository extends SessionRepository {
  readonly revoked: { userId: string; now: Date }[] = [];
  readonly created: NewSession[] = [];
  /** What `findById` answers; `null` simulates an unknown session. */
  snapshot: SessionSnapshot | null = null;
  /** What `findByRefreshTokenHash` answers; defaults to `snapshot`. */
  snapshotByHash: SessionSnapshot | null | undefined = undefined;
  /** What `rotate` answers; `false` simulates a lost race. */
  rotateResult = true;
  /** Set to make every read reject (a repository failure). */
  failure: Error | null = null;
  readonly found: string[] = [];
  readonly foundByHash: string[] = [];
  /** What `revoke` answers; `false` simulates a lost race. */
  revokeResult = true;
  readonly rotations: RotateRefreshToken[] = [];
  readonly revocations: RevokeSession[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  revokeOpen(userId: string, now: Date): Promise<void> {
    this.log.push('revokeOpen');
    this.revoked.push({ userId, now });
    return Promise.resolve();
  }

  create(session: NewSession): Promise<string> {
    this.log.push('create');
    this.created.push(session);
    return Promise.resolve('session-1');
  }

  findById(sessionId: string): Promise<SessionSnapshot | null> {
    this.log.push('findById');
    this.found.push(sessionId);
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve(this.snapshot);
  }

  findByRefreshTokenHash(hash: string): Promise<SessionSnapshot | null> {
    this.log.push('findByRefreshTokenHash');
    this.foundByHash.push(hash);
    if (this.failure) return Promise.reject(this.failure);
    return Promise.resolve(
      this.snapshotByHash === undefined ? this.snapshot : this.snapshotByHash,
    );
  }

  rotate(command: RotateRefreshToken): Promise<boolean> {
    this.log.push('rotate');
    this.rotations.push(command);
    return Promise.resolve(this.rotateResult);
  }

  revoke(command: RevokeSession): Promise<boolean> {
    this.log.push('revoke');
    this.revocations.push(command);
    return Promise.resolve(this.revokeResult);
  }
}

export class FakeAccessTokenIssuer extends AccessTokenIssuer {
  readonly issued: { claims: AccessTokenClaims; now: Date }[] = [];
  readonly verified: { token: string; now: Date }[] = [];
  verifiedClaims: AccessTokenClaims | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  issue(claims: AccessTokenClaims, now: Date): Promise<IssuedAccessToken> {
    this.log.push('issue');
    this.issued.push({ claims, now });
    return Promise.resolve({
      token: `token-${claims.generation}`,
      expiresAt: new Date(now.getTime() + 900_000),
    });
  }

  verify(token: string, now: Date): Promise<AccessTokenClaims | null> {
    this.log.push('verify-token');
    this.verified.push({ token, now });
    return Promise.resolve(this.verifiedClaims);
  }
}

export class FakeRefreshTokenGenerator extends RefreshTokenGenerator {
  readonly hashed: string[] = [];

  hash(token: string): string {
    this.hashed.push(token);
    return `hash:${token}`;
  }

  generate(): GeneratedRefreshToken {
    return { token: 'refresh-token', hash: 'refresh-hash' };
  }
}

export class FakeThrottleKeyHasher extends ThrottleKeyHasher {
  readonly inputs: string[] = [];

  hash(value: string): string {
    this.inputs.push(value);
    return `h:${value}`;
  }
}

const keyOf = (key: CounterKey): string =>
  `${key.policy}/${key.scope}/${key.keyHash}`;

/** In-memory counters keyed by `policy/scope/keyHash`; it keeps no rollback (the fake unit of work has none). */
export class FakeAttemptCounterRepository extends AttemptCounterRepository {
  private readonly rows = new Map<string, StoredCounter>();
  private nextId = 1;
  readonly saves: { id: string; state: CounterState }[] = [];
  readonly deleteExpiredCalls: {
    policy: string;
    now: Date;
    limit: number;
  }[] = [];
  failDeleteExpired = false;
  /** `lockById` rejects this many times, then works again. */
  lockByIdFailures = 0;

  constructor(private readonly log: CallLog) {
    super();
  }

  /** Puts a row in place before the test starts. */
  seed(key: CounterKey, state: CounterState): StoredCounter {
    const row = { id: `counter-${this.nextId++}`, ...state };
    this.rows.set(keyOf(key), row);
    return row;
  }

  row(key: CounterKey): StoredCounter | undefined {
    return this.rows.get(keyOf(key));
  }

  lockOrCreate(key: CounterKey, fresh: CounterState): Promise<StoredCounter> {
    this.log.push('counter.lockOrCreate');
    const existing = this.rows.get(keyOf(key));
    if (existing) return Promise.resolve({ ...existing });
    return Promise.resolve({ ...this.seed(key, fresh) });
  }

  lockById(id: string): Promise<StoredCounter | null> {
    this.log.push('counter.lockById');
    if (this.lockByIdFailures > 0) {
      this.lockByIdFailures -= 1;
      return Promise.reject(new Error('lockById failed'));
    }
    const row = [...this.rows.values()].find(
      (candidate) => candidate.id === id,
    );
    return Promise.resolve(row ? { ...row } : null);
  }

  save(id: string, state: CounterState): Promise<void> {
    this.log.push('counter.save');
    this.saves.push({ id, state });
    for (const [key, row] of this.rows) {
      if (row.id === id) this.rows.set(key, { id, ...state });
    }
    return Promise.resolve();
  }

  deleteByKey(key: CounterKey, _tx?: TransactionContext): Promise<void> {
    this.log.push('counter.deleteByKey');
    this.rows.delete(keyOf(key));
    return Promise.resolve();
  }

  deleteExpired(policy: string, now: Date, limit: number): Promise<number> {
    this.log.push('counter.deleteExpired');
    this.deleteExpiredCalls.push({ policy, now, limit });
    if (this.failDeleteExpired) {
      return Promise.reject(new Error('deleteExpired failed'));
    }
    return Promise.resolve(0);
  }
}
