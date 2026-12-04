import type { Clock } from '../../common/clock.js';
import type { Outbox } from '../../common/outbox.js';
import type { UnitOfWork } from '../../common/unit-of-work.js';
import {
  EmailAlreadyRegisteredError,
  USER_REGISTERED_EVENT,
  type AccountRegistration,
  type RegistrationCredentials,
} from '../../modules/identity/contracts/index.js';
import type { WeekCalendar } from '../../modules/weeks/contracts/index.js';
import type { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';

export interface RegisterAccountCommand {
  fullName: string;
  email: string;
  password: string;
  timeZone: unknown;
  locale: unknown;
  clientKey: string;
}

/**
 * Registration as one all-or-nothing use case (BR-001, AGENTS.md §3.9): user, session, personal
 * Workspace, OWNER Membership and the outbox event commit together; the email goes out after
 * commit through the outbox (§3.10).
 */
export class RegisterAccount {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly accounts: AccountRegistration,
    private readonly workspaces: PersonalWorkspaces,
    private readonly weeks: WeekCalendar,
    private readonly outbox: Outbox,
  ) {}

  async execute(
    command: RegisterAccountCommand,
  ): Promise<{ userId: string; credentials: RegistrationCredentials }> {
    // A throttled attempt stops here: no transaction, nothing to give back.
    const pending = await this.accounts.begin({
      clientKey: command.clientKey,
      password: command.password,
    });

    const now = this.clock.now();
    let registered;
    try {
      registered = await this.unitOfWork.run(async (tx) => {
        const account = await this.accounts.create(
          pending,
          {
            fullName: command.fullName,
            email: command.email,
            timeZone: command.timeZone,
            termsAcceptedAt: now,
          },
          tx,
        );
        const { workspaceId } = await this.workspaces.createPersonal(
          account.userId,
          tx,
        );
        await this.weeks.startHistory(workspaceId, account.timeZone, now, tx);
        await this.outbox.enqueue(
          {
            type: USER_REGISTERED_EVENT,
            ids: { userId: account.userId },
            locale:
              typeof command.locale === 'string' ? command.locale : undefined,
          },
          tx,
        );
        return account;
      });
    } catch (error) {
      // A taken email is the counted failure (AC-3); anything else is not the caller's failure.
      if (!(error instanceof EmailAlreadyRegisteredError)) {
        await this.accounts.abandon(pending);
      }
      throw error;
    }

    return {
      userId: registered.userId,
      credentials: await this.accounts.issueCredentials(registered, now),
    };
  }
}
