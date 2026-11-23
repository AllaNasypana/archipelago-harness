import type { INestApplication, Type } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { Clock } from '../../src/common/clock.js';
import { configureApp } from '../../src/configure-app.js';
import { JsonLogger } from '../../src/infrastructure/logging/json-logger.js';
import { OutboxPoller } from '../../src/infrastructure/outbox/outbox-poller.js';
import { GoogleIdentityProvider } from '../../src/modules/identity/application/google-identity-provider.js';
import { PasswordHasher } from '../../src/modules/identity/application/password-hasher.js';
import type { FakeClock } from './fake-clock.js';
import { ProtectedTestModule } from './protected-test.module.js';

export interface E2eAppOptions {
  clock?: FakeClock;
  hasher?: PasswordHasher;
  /** US-01-16-api: replaces the Google port (a fake); the real adapter makes no call at construction. */
  google?: GoogleIdentityProvider;
  /** Defaults to the test-only protected route; pass `[]` for the production module set. */
  extraImports?: Type<unknown>[];
}

/** AppModule through the production pipeline (`configureApp`), with an inert outbox poller. */
export async function createE2eApp(
  options: E2eAppOptions = {},
): Promise<INestApplication> {
  const builder = Test.createTestingModule({
    imports: [AppModule, ...(options.extraImports ?? [ProtectedTestModule])],
  })
    .overrideProvider(OutboxPoller)
    .useValue({});
  if (options.clock) builder.overrideProvider(Clock).useValue(options.clock);
  if (options.hasher) {
    builder.overrideProvider(PasswordHasher).useValue(options.hasher);
  }

  if (options.google) {
    builder.overrideProvider(GoogleIdentityProvider).useValue(options.google);
  }

  const moduleRef = await builder.setLogger(new JsonLogger()).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();
  return app;
}
