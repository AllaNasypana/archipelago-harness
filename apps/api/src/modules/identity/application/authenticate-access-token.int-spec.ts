import { AccessTokenIssuer } from './access-token-issuer.js';
import { SessionExpiredError, SessionInvalidError } from '../domain/errors.js';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  insertSession,
  sessionRows,
  setSessionGeneration,
} from '../../../../test/support/identity-fixtures.js';
import { uniqueClientIp } from '../../../../test/support/throttle-fixtures.js';

const DAY = 86_400_000;

describe('AuthenticateAccessToken against the database (AC-3, AC-5)', () => {
  let app: IdentityTestApp;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  const issuer = () => app.moduleRef.get(AccessTokenIssuer, { strict: false });

  async function signedIn() {
    const user = await createUser({
      passwordHash: await app.hasher.hash('pw'),
    });
    await app.signIn.execute({
      email: user.email,
      password: 'pw',
      clientKey: uniqueClientIp(),
    });
    const [row] = await sessionRows(user.id);
    return { user, row: row! };
  }

  it('accepts a JWT from the real issuer whose claims match the row (AC-5)', async () => {
    const { user, row } = await signedIn();
    const { token } = await issuer().issue(
      { userId: user.id, sessionId: row.id, generation: row.generation },
      app.clock.now(),
    );

    await expect(app.authenticate.execute(token)).resolves.toEqual({
      userId: user.id,
      sessionId: row.id,
    });
  });

  it('refuses a JWT whose sub is another user as SessionInvalidError (AC-5)', async () => {
    const { row } = await signedIn();
    const stranger = await createUser({});
    await setSessionGeneration(stranger.id, row.generation);
    const { token } = await issuer().issue(
      {
        userId: stranger.id,
        sessionId: row.id,
        generation: row.generation,
      },
      app.clock.now(),
    );

    await expect(app.authenticate.execute(token)).rejects.toBeInstanceOf(
      SessionInvalidError,
    );
  });

  it('refuses a JWT whose gen is off by one as SessionInvalidError (AC-5)', async () => {
    const { user, row } = await signedIn();
    const { token } = await issuer().issue(
      { userId: user.id, sessionId: row.id, generation: row.generation + 1 },
      app.clock.now(),
    );

    await expect(app.authenticate.execute(token)).rejects.toBeInstanceOf(
      SessionInvalidError,
    );
  });

  it('refuses a seeded session at its absolute deadline as SessionExpiredError and accepts it 1 ms earlier (AC-3)', async () => {
    const deadline = new Date(app.clock.now().getTime() + DAY);
    const user = await createUser({});
    await setSessionGeneration(user.id, 3);
    const sessionId = await insertSession({
      userId: user.id,
      generation: 3,
      createdAt: app.clock.now(),
      absoluteExpiresAt: deadline,
      lastActivityAt: app.clock.now(),
    });
    const claims = { userId: user.id, sessionId, generation: 3 };

    app.clock.set(new Date(deadline.getTime() - 1));
    const early = await issuer().issue(claims, app.clock.now());
    await expect(app.authenticate.execute(early.token)).resolves.toEqual({
      userId: user.id,
      sessionId,
    });

    app.clock.set(deadline);
    const late = await issuer().issue(claims, app.clock.now());
    await expect(app.authenticate.execute(late.token)).rejects.toBeInstanceOf(
      SessionExpiredError,
    );
  });
});
