import type { TransactionContext } from '../../../common/unit-of-work.js';

export type IdentityProvider = 'GOOGLE';

export interface NewExternalIdentity {
  userId: string;
  provider: IdentityProvider;
  subject: string;
  emailAtLink: string;
  linkedAt: Date;
}

// Port (US-01-16-api).
export abstract class ExternalIdentityRepository {
  abstract findUserIdBySubject(
    provider: IdentityProvider,
    subject: string,
    tx: TransactionContext,
  ): Promise<string | null>;

  /** Throws `GoogleSignInFailedError`: `account_exists` on a `(provider, subject)` unique violation, `already_linked` on a `(user_id, provider)` one. */
  abstract insert(
    identity: NewExternalIdentity,
    tx: TransactionContext,
  ): Promise<void>;
}
