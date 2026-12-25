import {
  type TransactionContext,
  UnitOfWork,
} from '../../src/common/unit-of-work.js';
import { Outbox, type NewOutboxEvent } from '../../src/common/outbox.js';
import {
  EmailSender,
  type EmailMessage,
} from '../../src/common/email-sender.js';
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
  type ApplyGoogleLink,
  type LinkTarget,
  type NewUser,
  type ResetPassword,
  type VerificationRequestState,
} from '../../src/modules/identity/application/account-repository.js';
import {
  ExternalIdentityRepository,
  type IdentityProvider,
  type NewExternalIdentity,
} from '../../src/modules/identity/application/external-identity-repository.js';
import {
  EmailVerificationRepository,
  type NewVerificationToken,
  type StoredVerificationToken,
} from '../../src/modules/identity/application/email-verification-repository.js';
import {
  PasswordResetTokenRepository,
  type NewPasswordResetToken,
  type StoredPasswordResetToken,
} from '../../src/modules/identity/application/password-reset-token-repository.js';
import {
  EmailVerificationTokenGenerator,
  type GeneratedVerificationToken,
} from '../../src/modules/identity/application/email-verification-token-generator.js';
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
  readonly verified: { userId: string; now: Date }[] = [];
  /** What `lockVerificationRequest` answers per user id; a missing id is an unknown user (US-01-14-api). */
  verificationStates: Record<string, VerificationRequestState> = {};
  readonly locked: string[] = [];
  readonly recordedRequests: { userId: string; at: Date }[] = [];
  readonly resets: ResetPassword[] = [];
  /** What `resetPassword` answers: the account's normalized email (US-01-10-api). */
  resetEmail = 'user@example.com';
  /** Runs inside `lockVerificationRequest`, after the lock is held (e.g. to advance the clock). */
  onLock: (() => void) | null = null;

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

  markEmailVerified(
    userId: string,
    now: Date,
    _tx: TransactionContext,
  ): Promise<void> {
    this.log.push('markEmailVerified');
    this.verified.push({ userId, now });
    return Promise.resolve();
  }

  lockVerificationRequest(
    userId: string,
    _tx: TransactionContext,
  ): Promise<VerificationRequestState | null> {
    this.log.push('lockVerificationRequest');
    this.locked.push(userId);
    this.onLock?.();
    return Promise.resolve(this.verificationStates[userId] ?? null);
  }

  recordVerificationEmailRequest(
    userId: string,
    at: Date,
    _tx: TransactionContext,
  ): Promise<void> {
    this.log.push('recordVerificationEmailRequest');
    this.recordedRequests.push({ userId, at });
    return Promise.resolve();
  }

  resetPassword(
    command: ResetPassword,
    _tx: TransactionContext,
  ): Promise<string> {
    this.log.push('resetPassword');
    this.resets.push(command);
    return Promise.resolve(this.resetEmail);
  }

  /** What `advanceSessionGenerationOf` answers (US-01-16-api). */
  nextOwnGeneration = 7;
  readonly ownAdvances: { userId: string; tx: TransactionContext }[] = [];

  advanceSessionGenerationOf(
    userId: string,
    tx: TransactionContext,
  ): Promise<number> {
    this.log.push('advanceOf');
    this.ownAdvances.push({ userId, tx });
    return Promise.resolve(this.nextOwnGeneration);
  }

  /** What `lockLinkTarget` answers per normalized email; a missing key is "no account" (US-01-17-api). */
  linkTargets: Record<string, LinkTarget> = {};
  readonly linkLocks: string[] = [];
  readonly googleLinks: { command: ApplyGoogleLink; tx: TransactionContext }[] =
    [];
  /** What `applyGoogleLink` answers: the new session generation. */
  nextLinkGeneration = 9;

  lockLinkTarget(
    emailNormalized: string,
    _tx: TransactionContext,
  ): Promise<LinkTarget | null> {
    this.log.push('lockLinkTarget');
    this.linkLocks.push(emailNormalized);
    return Promise.resolve(this.linkTargets[emailNormalized] ?? null);
  }

  applyGoogleLink(
    command: ApplyGoogleLink,
    tx: TransactionContext,
  ): Promise<number> {
    this.log.push('applyGoogleLink');
    this.googleLinks.push({ command, tx });
    return Promise.resolve(this.nextLinkGeneration);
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
  /** Awaited before `lockOrCreate` looks the row up: lets a test hold an attempt at the lock. */
  beforeLock: ((key: CounterKey) => Promise<void> | void) | null = null;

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

  async lockOrCreate(
    key: CounterKey,
    fresh: CounterState,
  ): Promise<StoredCounter> {
    await this.beforeLock?.(key);
    this.log.push('counter.lockOrCreate');
    const existing = this.rows.get(keyOf(key));
    if (existing) return { ...existing };
    return { ...this.seed(key, fresh) };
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

/**
 * Holds the first attempt that reaches the lock of `scope`, later ones pass: `arrived` resolves
 * when it is there, `letGo` lets it take the lock.
 */
export function holdFirstAtLock(
  counters: FakeAttemptCounterRepository,
  scope: CounterKey['scope'],
): { arrived: Promise<void>; letGo: () => void } {
  let arrive!: () => void;
  let letGo!: () => void;
  const arrived = new Promise<void>((resolve) => (arrive = resolve));
  const gate = new Promise<void>((resolve) => (letGo = resolve));
  let held = false;
  counters.beforeLock = (key) => {
    if (held || key.scope !== scope) return;
    held = true;
    arrive();
    return gate;
  };
  return { arrived, letGo };
}

/** Scripted token store: `stored` is what `findForUpdate` answers; `consumeResult` false simulates a lost race. */
export class FakeEmailVerificationRepository extends EmailVerificationRepository {
  readonly issued: NewVerificationToken[] = [];
  readonly lookups: string[] = [];
  readonly consumed: { id: string; now: Date }[] = [];
  stored: StoredVerificationToken | null = null;
  consumeResult = true;

  constructor(private readonly log: CallLog) {
    super();
  }

  issue(token: NewVerificationToken, _tx: TransactionContext): Promise<void> {
    this.log.push('issue');
    this.issued.push(token);
    return Promise.resolve();
  }

  /** US-01-17-api. Not called by `issue` here: an extra log entry would break the call-order tests. */
  readonly invalidations: { userId: string; now: Date }[] = [];

  invalidateUnused(
    userId: string,
    now: Date,
    _tx: TransactionContext,
  ): Promise<void> {
    this.log.push('invalidateUnused');
    this.invalidations.push({ userId, now });
    return Promise.resolve();
  }

  findForUpdate(
    tokenHash: string,
    _tx: TransactionContext,
  ): Promise<StoredVerificationToken | null> {
    this.log.push('findForUpdate');
    this.lookups.push(tokenHash);
    return Promise.resolve(this.stored);
  }

  consume(id: string, now: Date, _tx: TransactionContext): Promise<boolean> {
    this.log.push('consume');
    this.consumed.push({ id, now });
    return Promise.resolve(this.consumeResult);
  }
}

/**
 * Records `issue` calls (log entry `issue`). `find` (the unlocked pre-check) and `findForUpdate`
 * take separate scripted answers, `found` and `stored`, so a test can show a valid row to the
 * pre-check and a consumed one under the lock (US-01-10-api).
 */
export class FakePasswordResetTokenRepository extends PasswordResetTokenRepository {
  readonly issued: NewPasswordResetToken[] = [];
  readonly lookups: string[] = [];
  readonly lockedLookups: string[] = [];
  readonly consumed: { id: string; now: Date }[] = [];
  found: StoredPasswordResetToken | null = null;
  stored: StoredPasswordResetToken | null = null;
  consumeResult = true;

  constructor(private readonly log: CallLog) {
    super();
  }

  issue(token: NewPasswordResetToken, _tx: TransactionContext): Promise<void> {
    this.log.push('issue');
    this.issued.push(token);
    return Promise.resolve();
  }

  find(
    tokenHash: string,
    _tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null> {
    this.log.push('find');
    this.lookups.push(tokenHash);
    return Promise.resolve(this.found);
  }

  findForUpdate(
    tokenHash: string,
    _tx: TransactionContext,
  ): Promise<StoredPasswordResetToken | null> {
    this.log.push('findForUpdate');
    this.lockedLookups.push(tokenHash);
    return Promise.resolve(this.stored);
  }

  consume(id: string, now: Date, _tx: TransactionContext): Promise<boolean> {
    this.log.push('consume');
    this.consumed.push({ id, now });
    return Promise.resolve(this.consumeResult);
  }
}

export class FakeEmailVerificationTokenGenerator extends EmailVerificationTokenGenerator {
  readonly hashed: string[] = [];

  generate(): GeneratedVerificationToken {
    return { token: 'token-1', hash: 'hash-1' };
  }

  hash(token: string): string {
    this.hashed.push(token);
    return `hash:${token}`;
  }
}

/** Records every message; `failure` makes `send` reject. Its log entry is `send`. */
export class RecordingEmailSender extends EmailSender {
  readonly messages: EmailMessage[] = [];
  failure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  send(message: EmailMessage): Promise<void> {
    this.log.push('send');
    this.messages.push(message);
    return this.failure ? Promise.reject(this.failure) : Promise.resolve();
  }
}

/** Records every enqueued event; its log entry is `enqueue`. */
export class FakeOutbox extends Outbox {
  readonly events: { event: NewOutboxEvent; tx: TransactionContext }[] = [];

  constructor(private readonly log: CallLog) {
    super();
  }

  enqueue(event: NewOutboxEvent, tx: TransactionContext): Promise<void> {
    this.log.push('enqueue');
    this.events.push({ event, tx });
    return Promise.resolve();
  }
}

/** Subject -> user id; `insertFailure` makes `insert` reject (`GoogleSignInFailedError('account_exists')` or `'already_linked'`). */
export class FakeExternalIdentityRepository extends ExternalIdentityRepository {
  readonly known = new Map<string, string>();
  readonly lookups: {
    provider: IdentityProvider;
    subject: string;
    tx: TransactionContext;
  }[] = [];
  readonly inserted: {
    identity: NewExternalIdentity;
    tx: TransactionContext;
  }[] = [];
  insertFailure: Error | null = null;

  constructor(private readonly log: CallLog) {
    super();
  }

  findUserIdBySubject(
    provider: IdentityProvider,
    subject: string,
    tx: TransactionContext,
  ): Promise<string | null> {
    this.log.push('findUserIdBySubject');
    this.lookups.push({ provider, subject, tx });
    return Promise.resolve(this.known.get(subject) ?? null);
  }

  insert(identity: NewExternalIdentity, tx: TransactionContext): Promise<void> {
    this.log.push('insertIdentity');
    this.inserted.push({ identity, tx });
    return this.insertFailure
      ? Promise.reject(this.insertFailure)
      : Promise.resolve();
  }
}
