import type { Clock } from '../../common/clock.js';
import type { Outbox } from '../../common/outbox.js';
import type { UnitOfWork } from '../../common/unit-of-work.js';
import {
  GoogleSignInFailedError,
  USER_REGISTERED_EVENT,
  type GoogleSignIn,
  type RegistrationCredentials,
} from '../../modules/identity/contracts/index.js';
import type { WeekCalendar } from '../../modules/weeks/contracts/index.js';
import type { PersonalWorkspaces } from '../../modules/workspaces/contracts/index.js';

export interface ContinueWithGoogleCommand {
  code: string;
  codeVerifier: string;
  nonce: string;
  timeZone: unknown;
  locale: unknown;
  clientKey: string;
}

/**
 * "Continue with Google" as one use case (GOOG-01): a known `sub` signs in; an unknown one whose verified email matches an account links it (GOOG-04); otherwise it creates
 * user, identity, session, personal Workspace, OWNER Membership and the outbox event in one
 * transaction (AGENTS.md §3.9). Google is called before it, never inside it.
 */
export class ContinueWithGoogle {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly clock: Clock,
    private readonly google: GoogleSignIn,
    private readonly workspaces: PersonalWorkspaces,
    private readonly weeks: WeekCalendar,
    private readonly outbox: Outbox,
  ) {}

  async execute(command: ContinueWithGoogleCommand): Promise<{
    userId: string;
    isNewAccount: boolean;
    credentials: RegistrationCredentials;
  }> {
    // A throttled or refused attempt stops here: no transaction, nothing to give back.
    const pending = await this.google.begin({
      code: command.code,
      codeVerifier: command.codeVerifier,
      nonce: command.nonce,
      clientKey: command.clientKey,
    });

    const now = this.clock.now();
    let outcome;
    try {
      outcome = await this.unitOfWork.run(async (tx) => {
        const known = await this.google.signInKnown(pending, now, tx);
        if (known) return { account: known, isNewAccount: false };

        const linked = await this.google.link(pending, now, tx);
        if (linked) return { account: linked, isNewAccount: false };

        const account = await this.google.create(
          pending,
          { timeZone: command.timeZone, now },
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
        return { account, isNewAccount: true };
      });
    } catch (error) {
      // A refusal is the counted failure (AC-5); anything else is not the caller's failure.
      if (!(error instanceof GoogleSignInFailedError)) {
        await this.google.abandon(pending);
      }
      throw error;
    }

    return {
      userId: outcome.account.userId,
      isNewAccount: outcome.isNewAccount,
      credentials: await this.google.issueCredentials(outcome.account, now),
    };
  }
}
