import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { Clock } from '../../src/common/clock.js';
import { Outbox } from '../../src/common/outbox.js';
import { JsonLogger } from '../../src/infrastructure/logging/json-logger.js';
import { OutboxPoller } from '../../src/infrastructure/outbox/outbox-poller.js';
import { AttemptCounterRepository } from '../../src/modules/identity/application/attempt-counter-repository.js';
import { AccountRepository } from '../../src/modules/identity/application/account-repository.js';
import { PasswordHasher } from '../../src/modules/identity/application/password-hasher.js';
import { EmailVerificationRepository } from '../../src/modules/identity/application/email-verification-repository.js';
import { ExternalIdentityRepository } from '../../src/modules/identity/application/external-identity-repository.js';
import { GoogleIdentityProvider } from '../../src/modules/identity/application/google-identity-provider.js';
import { RefreshTokenGenerator } from '../../src/modules/identity/application/refresh-token-generator.js';
import { SessionRepository } from '../../src/modules/identity/application/session-repository.js';
import { TimeZoneHistoryRepository } from '../../src/modules/weeks/application/time-zone-history-repository.js';
import { WorkspaceRepository } from '../../src/modules/workspaces/application/workspace-repository.js';
import { ContinueWithGoogle } from '../../src/workflows/registration/continue-with-google.js';
import { RegisterAccount } from '../../src/workflows/registration/register-account.js';
import { RegistrationModule } from '../../src/workflows/registration/registration.module.js';
import { FakeClock } from './fake-clock.js';
import { FakeGoogleIdentityProvider } from './fake-google-identity-provider.js';
import { FakePasswordHasher } from './fake-password-hasher.js';

/** Test-only replacements for the ports the registration write steps go through (AC-5). */
export interface RegistrationOverrides {
  accounts?: AccountRepository;
  sessions?: SessionRepository;
  workspaces?: WorkspaceRepository;
  outbox?: Outbox;
  refreshTokens?: RefreshTokenGenerator;
  /** US-01-16-api: replaces the fake Google port the module always uses. */
  google?: GoogleIdentityProvider;
  externalIdentities?: ExternalIdentityRepository;
  /** US-01-17-api: lets a link test fail `invalidateUnused`. */
  emailVerifications?: EmailVerificationRepository;
  /** US-03-11-api: lets a test fail the timezone history write. */
  timeZoneHistory?: TimeZoneHistoryRepository;
  /** US-00-42-api: lets a test hold an attempt at the counter lock. */
  counters?: AttemptCounterRepository;
}

export interface RegistrationTestApp {
  moduleRef: TestingModule;
  clock: FakeClock;
  hasher: FakePasswordHasher;
  registerAccount: RegisterAccount;
  /** The Google port every test module uses, so no int test reaches Google (ADR-002). */
  google: GoogleIdentityProvider;
  /** Looked up on access: the provider exists only after US-01-16-api IMPLEMENTATION. */
  readonly continueWithGoogle: ContinueWithGoogle;
  close(): Promise<void>;
}

/**
 * The real RegistrationModule and Prisma; only the clock, the (slow) hasher and the outbox poller
 * are replaced, plus the ports in `override`. `setLogger` runs before `compile()`: the default
 * testing logger would discard `log` and `warn`.
 */
export async function compileRegistrationTestModule(
  options: { override?: RegistrationOverrides } = {},
): Promise<RegistrationTestApp> {
  const clock = new FakeClock();
  const hasher = new FakePasswordHasher();
  const { override = {} } = options;

  const builder = Test.createTestingModule({
    imports: [ConfigModule.forRoot(), RegistrationModule],
  })
    .overrideProvider(Clock)
    .useValue(clock)
    .overrideProvider(PasswordHasher)
    .useValue(hasher)
    .overrideProvider(OutboxPoller)
    .useValue({});
  if (override.accounts) {
    builder.overrideProvider(AccountRepository).useValue(override.accounts);
  }
  if (override.sessions) {
    builder.overrideProvider(SessionRepository).useValue(override.sessions);
  }
  if (override.workspaces) {
    builder.overrideProvider(WorkspaceRepository).useValue(override.workspaces);
  }
  if (override.refreshTokens) {
    builder
      .overrideProvider(RefreshTokenGenerator)
      .useValue(override.refreshTokens);
  }
  const google = override.google ?? new FakeGoogleIdentityProvider();
  builder.overrideProvider(GoogleIdentityProvider).useValue(google);
  if (override.externalIdentities) {
    builder
      .overrideProvider(ExternalIdentityRepository)
      .useValue(override.externalIdentities);
  }
  if (override.emailVerifications) {
    builder
      .overrideProvider(EmailVerificationRepository)
      .useValue(override.emailVerifications);
  }
  if (override.timeZoneHistory) {
    builder
      .overrideProvider(TimeZoneHistoryRepository)
      .useValue(override.timeZoneHistory);
  }
  if (override.counters) {
    builder
      .overrideProvider(AttemptCounterRepository)
      .useValue(override.counters);
  }
  if (override.outbox)
    builder.overrideProvider(Outbox).useValue(override.outbox);

  const moduleRef = await builder.setLogger(new JsonLogger()).compile();
  await moduleRef.init();

  return {
    moduleRef,
    clock,
    hasher,
    registerAccount: moduleRef.get(RegisterAccount, { strict: false }),
    google,
    get continueWithGoogle() {
      return moduleRef.get(ContinueWithGoogle, { strict: false });
    },
    close: () => moduleRef.close(),
  };
}
