import type { UnitOfWork } from '../../../common/unit-of-work.js';
import { SessionInvalidError } from '../domain/errors.js';
import type { AccountRepository } from './account-repository.js';

export interface AccountView {
  fullName: string;
  email: string;
  emailVerified: boolean;
}

export class GetAccount {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly accounts: AccountRepository,
  ) {}

  async execute(userId: string): Promise<AccountView> {
    const profile = await this.unitOfWork.run((tx) =>
      this.accounts.findAccount(userId, tx),
    );
    if (!profile) throw new SessionInvalidError();
    return {
      fullName: profile.fullName,
      email: profile.email,
      emailVerified: profile.emailVerifiedAt !== null,
    };
  }
}
