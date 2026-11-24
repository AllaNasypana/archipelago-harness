import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { Clock } from '../../src/common/clock.js';
import { Outbox } from '../../src/common/outbox.js';
import { UnitOfWork } from '../../src/common/unit-of-work.js';
import { OutboxPoller } from '../../src/infrastructure/outbox/outbox-poller.js';
import { AttemptCounterRepository } from '../../src/modules/identity/application/attempt-counter-repository.js';
import { AccountRepository } from '../../src/modules/identity/application/account-repository.js';
import { ExternalIdentityRepository } from '../../src/modules/identity/application/external-identity-repository.js';
import { EmailVerificationRepository } from '../../src/modules/identity/application/email-verification-repository.js';
import { RequestVerificationEmail } from '../../src/modules/identity/application/request-verification-email.js';
import { RequestPasswordReset } from '../../src/modules/identity/application/request-password-reset.js';
import { ConfirmPasswordReset } from '../../src/modules/identity/application/confirm-password-reset.js';
import { VerifyEmail } from '../../src/modules/identity/application/verify-email.js';
import { AuthenticateAccessToken } from '../../src/modules/identity/application/authenticate-access-token.js';
import { PasswordHasher } from '../../src/modules/identity/application/password-hasher.js';
import { SessionRepository } from '../../src/modules/identity/application/session-repository.js';
import { SignIn } from '../../src/modules/identity/application/sign-in.js';
import { IdentityModule } from '../../src/modules/identity/identity.module.js';
import { FakeClock } from './fake-clock.js';
import { FakePasswordHasher } from './fake-password-hasher.js';

export interface IdentityTestApp {
  moduleRef: TestingModule;
  clock: FakeClock;
  hasher: FakePasswordHasher;
  unitOfWork: UnitOfWork;
  accounts: AccountRepository;
  /** Looked up on access: the provider exists only after US-01-12-api IMPLEMENTATION. */
  readonly counters: AttemptCounterRepository;
  sessions: SessionRepository;
  /** Looked up on access: the providers exist only after US-01-06-api IMPLEMENTATION. */
  readonly verifyEmail: VerifyEmail;
  readonly verifications: EmailVerificationRepository;
  /** Looked up on access: the providers exist only after US-01-14-api IMPLEMENTATION. */
  readonly requestVerificationEmail: RequestVerificationEmail;
  readonly outbox: Outbox;
  /** Looked up on access: the provider exists only after US-01-09-api IMPLEMENTATION. */
  readonly requestPasswordReset: RequestPasswordReset;
  /** Looked up on access: the provider exists only after US-01-10-api IMPLEMENTATION. */
  readonly confirmPasswordReset: ConfirmPasswordReset;
  /** Looked up on access: the provider exists only after US-01-16-api IMPLEMENTATION. */
  readonly externalIdentities: ExternalIdentityRepository;
  signIn: SignIn;
  authenticate: AuthenticateAccessToken;
  close(): Promise<void>;
}

/** The real IdentityModule and Prisma; only the clock and the (slow) hasher are replaced. */
export async function compileIdentityTestModule(): Promise<IdentityTestApp> {
  const clock = new FakeClock();
  const hasher = new FakePasswordHasher();
  const moduleRef = await Test.createTestingModule({
    imports: [ConfigModule.forRoot(), IdentityModule],
  })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(PasswordHasher)
    .useValue(hasher)
    .overrideProvider(OutboxPoller)
    .useValue({})
    .compile();
  await moduleRef.init();

  return {
    moduleRef,
    clock,
    hasher,
    unitOfWork: moduleRef.get(UnitOfWork, { strict: false }),
    accounts: moduleRef.get(AccountRepository, { strict: false }),
    get counters() {
      return moduleRef.get(AttemptCounterRepository, { strict: false });
    },
    sessions: moduleRef.get(SessionRepository, { strict: false }),
    get verifyEmail() {
      return moduleRef.get(VerifyEmail, { strict: false });
    },
    get verifications() {
      return moduleRef.get(EmailVerificationRepository, { strict: false });
    },
    get requestVerificationEmail() {
      return moduleRef.get(RequestVerificationEmail, { strict: false });
    },
    get outbox() {
      return moduleRef.get(Outbox, { strict: false });
    },
    get requestPasswordReset() {
      return moduleRef.get(RequestPasswordReset, { strict: false });
    },
    get confirmPasswordReset() {
      return moduleRef.get(ConfirmPasswordReset, { strict: false });
    },
    get externalIdentities() {
      return moduleRef.get(ExternalIdentityRepository, { strict: false });
    },
    signIn: moduleRef.get(SignIn, { strict: false }),
    authenticate: moduleRef.get(AuthenticateAccessToken, { strict: false }),
    close: () => moduleRef.close(),
  };
}
