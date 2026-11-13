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
  type AdvanceSessionGeneration,
} from '../../src/modules/identity/application/account-repository.js';
import {
  RefreshTokenGenerator,
  type GeneratedRefreshToken,
} from '../../src/modules/identity/application/refresh-token-generator.js';
import {
  SessionRepository,
  type NewSession,
  type SessionReference,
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

  constructor(
    private readonly log: CallLog,
    private readonly credentials: Record<string, AccountCredentials> = {},
  ) {
    super();
  }

  findCredentials(emailNormalized: string): Promise<AccountCredentials | null> {
    this.log.push('findCredentials');
    this.lookups.push(emailNormalized);
    return Promise.resolve(this.credentials[emailNormalized] ?? null);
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
  readonly checked: SessionReference[] = [];
  current = true;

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

  isCurrent(reference: SessionReference): Promise<boolean> {
    this.log.push('isCurrent');
    this.checked.push(reference);
    return Promise.resolve(this.current);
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
  generate(): GeneratedRefreshToken {
    return { token: 'refresh-token', hash: 'refresh-hash' };
  }
}
