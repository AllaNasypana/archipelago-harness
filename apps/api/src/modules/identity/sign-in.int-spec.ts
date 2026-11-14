import {
  InvalidCredentialsError,
  SessionInvalidError,
} from './domain/errors.js';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  sessionRows,
  setPasswordHash,
  userRow,
} from '../../../test/support/identity-fixtures.js';
import { uniqueClientIp } from '../../../test/support/throttle-fixtures.js';

describe('sign-in against the database (SES-01, ADR-010)', () => {
  let app: IdentityTestApp;

  beforeEach(async () => {
    app = await compileIdentityTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  async function account(password = 'pw') {
    const user = await createUser({
      passwordHash: await app.hasher.hash(password),
    });
    return { ...user, password };
  }

  it('revokes the first session when the user signs in again (AC-3)', async () => {
    const { id, email, password } = await account();

    const first = await app.signIn.execute({
      email,
      password,
      clientKey: uniqueClientIp(),
    });
    const second = await app.signIn.execute({
      email,
      password,
      clientKey: uniqueClientIp(),
    });

    const [s1, s2] = await sessionRows(id);
    const generation = (await userRow(id)).session_generation;
    expect(generation).toBe(2);
    expect(s1!.revoked_at).not.toBeNull();
    expect(s1!.generation).toBeLessThan(generation);
    expect(s2).toMatchObject({ revoked_at: null, generation });
    await expect(
      app.authenticate.execute(first.accessToken),
    ).rejects.toBeInstanceOf(SessionInvalidError);
    await expect(app.authenticate.execute(second.accessToken)).resolves.toEqual(
      {
        userId: id,
        sessionId: s2!.id,
      },
    );
  });

  it('leaves exactly one accepted session after two concurrent sign-ins (AC-7)', async () => {
    const { id, email, password } = await account();

    for (let round = 0; round < 20; round += 1) {
      const before = (await userRow(id)).session_generation;

      const results = await Promise.all([
        app.signIn.execute({ email, password, clientKey: uniqueClientIp() }),
        app.signIn.execute({ email, password, clientKey: uniqueClientIp() }),
      ]);

      const generation = (await userRow(id)).session_generation;
      expect(generation).toBe(before + 2);
      const open = (await sessionRows(id)).filter(
        (row) => row.revoked_at === null,
      );
      expect(open).toHaveLength(1);
      expect(open[0]!.generation).toBe(generation);
      const accepted = await Promise.all(
        results.map((result) =>
          app.authenticate.execute(result.accessToken).then(
            () => true,
            () => false,
          ),
        ),
      );
      expect(accepted.filter(Boolean)).toHaveLength(1);
    }
  });

  describe.each([
    ['without a rehash', false],
    ['with a rehash pending (F11b)', true],
  ])(
    'a password change that commits after the verify, %s (F11)',
    (_name, rehashNeeded) => {
      it('answers InvalidCredentialsError and changes nothing', async () => {
        const { id, email, password } = await account();
        const earlier = await app.signIn.execute({
          email,
          password,
          clientKey: uniqueClientIp(),
        });
        const before = await sessionRows(id);
        const generationBefore = (await userRow(id)).session_generation;
        app.hasher.rehashNeeded = rehashNeeded;
        app.hasher.beforeVerifyResolves = () =>
          setPasswordHash(id, 'fake$changed-elsewhere');
        app.hasher.verifyCalls.length = 0;

        await expect(
          app.signIn.execute({ email, password, clientKey: uniqueClientIp() }),
        ).rejects.toBeInstanceOf(InvalidCredentialsError);

        expect(app.hasher.verifyCalls).toHaveLength(1);
        const user = await userRow(id);
        expect(user.session_generation).toBe(generationBefore);
        expect(user.password_hash).toBe('fake$changed-elsewhere');
        const after = await sessionRows(id);
        expect(after).toEqual(before);
        expect(after.filter((row) => row.revoked_at === null)).toHaveLength(1);
        await expect(
          app.authenticate.execute(earlier.accessToken),
        ).resolves.toMatchObject({
          userId: id,
        });
      });
    },
  );
});
