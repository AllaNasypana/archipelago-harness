import { ConfigModule } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import { Clock } from '../../src/common/clock.js';
import { Outbox } from '../../src/common/outbox.js';
import { JsonLogger } from '../../src/infrastructure/logging/json-logger.js';
import { OutboxPoller } from '../../src/infrastructure/outbox/outbox-poller.js';
import { AccountRepository } from '../../src/modules/identity/application/account-repository.js';
import { PasswordHasher } from '../../src/modules/identity/application/password-hasher.js';
import { RefreshTokenGenerator } from '../../src/modules/identity/application/refresh-token-generator.js';
import { SessionRepository } from '../../src/modules/identity/application/session-repository.js';
import { WorkspaceRepository } from '../../src/modules/workspaces/application/workspace-repository.js';
import { RegisterAccount } from '../../src/workflows/registration/register-account.js';
import { RegistrationModule } from '../../src/workflows/registration/registration.module.js';
import { FakeClock } from './fake-clock.js';
import { FakePasswordHasher } from './fake-password-hasher.js';

/** Test-only replacements for the ports the registration write steps go through (AC-5). */
export interface RegistrationOverrides {
  accounts?: AccountRepository;
  sessions?: SessionRepository;
  workspaces?: WorkspaceRepository;
  outbox?: Outbox;
  refreshTokens?: RefreshTokenGenerator;
}

export interface RegistrationTestApp {
  moduleRef: TestingModule;
  clock: FakeClock;
  hasher: FakePasswordHasher;
  registerAccount: RegisterAccount;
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
  if (override.outbox)
    builder.overrideProvider(Outbox).useValue(override.outbox);

  const moduleRef = await builder.setLogger(new JsonLogger()).compile();
  await moduleRef.init();

  return {
    moduleRef,
    clock,
    hasher,
    registerAccount: moduleRef.get(RegisterAccount, { strict: false }),
    close: () => moduleRef.close(),
  };
}
