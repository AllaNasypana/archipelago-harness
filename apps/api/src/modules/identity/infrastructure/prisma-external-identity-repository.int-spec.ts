import { randomUUID } from 'node:crypto';
import {
  compileIdentityTestModule,
  type IdentityTestApp,
} from '../../../../test/support/identity-test-module.js';
import {
  cleanIdentity,
  closeIdentityDb,
  createUser,
  db,
  externalIdentitiesOf,
  insertExternalIdentity,
} from '../../../../test/support/identity-fixtures.js';
import { GoogleSignInFailedError } from '../domain/errors.js';

const LINKED_AT = new Date('2026-02-01T00:00:00.000Z');
const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('PrismaExternalIdentityRepository (US-01-16-api)', () => {
  let app: IdentityTestApp;

  const find = (subject: string) =>
    app.unitOfWork.run((tx) =>
      app.externalIdentities.findUserIdBySubject('GOOGLE', subject, tx),
    );
  const insert = (userId: string, subject: string, emailAtLink = 'a@b.test') =>
    app.unitOfWork.run((tx) =>
      app.externalIdentities.insert(
        {
          userId,
          provider: 'GOOGLE',
          subject,
          emailAtLink,
          linkedAt: LINKED_AT,
        },
        tx,
      ),
    );

  beforeEach(async () => {
    app = await compileIdentityTestModule();
  });

  afterEach(async () => {
    await cleanIdentity();
    await app?.close();
  });

  afterAll(closeIdentityDb);

  describe('insert and findUserIdBySubject (AC-2, AC-4)', () => {
    it('stores the link and finds its user by the subject (AC-2)', async () => {
      const user = await createUser({ passwordHash: null });
      const subject = `sub-${randomUUID()}`;

      await insert(user.id, subject, 'Ada@Example.COM');

      await expect(find(subject)).resolves.toBe(user.id);
      const rows = await externalIdentitiesOf(user.id);
      expect(rows).toHaveLength(1);
      expect(rows[0]).toMatchObject({
        user_id: user.id,
        provider: 'GOOGLE',
        subject,
        email_at_link: 'Ada@Example.COM',
        linked_at: LINKED_AT,
      });
      expect(rows[0]!.id).toMatch(UUID_V7);
    });

    it('answers null for an unknown subject (AC-1)', async () => {
      const user = await createUser({ passwordHash: null });
      await insert(user.id, `sub-${randomUUID()}`);

      await expect(find(`sub-${randomUUID()}`)).resolves.toBeNull();
    });

    it('matches the subject exactly, not by case (AC-1)', async () => {
      const user = await createUser({ passwordHash: null });
      await insert(user.id, 'AbC-123');

      await expect(find('abc-123')).resolves.toBeNull();
      await expect(find('AbC-123')).resolves.toBe(user.id);
    });

    it('refuses a second link of the same (GOOGLE, sub) with account_exists (AC-4)', async () => {
      const first = await createUser({ passwordHash: null });
      const second = await createUser({ passwordHash: null });
      const subject = `sub-${randomUUID()}`;
      await insert(first.id, subject);

      const error = await insert(second.id, subject).then(
        () => undefined,
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(GoogleSignInFailedError);
      expect(error).toMatchObject({ reason: 'account_exists' });
      expect(await externalIdentitiesOf(second.id)).toEqual([]);
      await expect(find(subject)).resolves.toBe(first.id);
    });

    it('rethrows the one-identity-per-account violation unchanged, not as account_exists (AC-4)', async () => {
      const user = await createUser({ passwordHash: null });
      await insert(user.id, `sub-${randomUUID()}`);

      const error = await insert(user.id, `sub-${randomUUID()}`).then(
        () => undefined,
        (caught: unknown) => caught,
      );

      expect(error).toBeInstanceOf(Error);
      expect(error).not.toBeInstanceOf(GoogleSignInFailedError);
      expect(error).toMatchObject({ code: 'P2002' });
      expect(await externalIdentitiesOf(user.id)).toHaveLength(1);
    });

    it('sees a link written by the fixture helper too (AC-1)', async () => {
      const user = await createUser({ passwordHash: null });
      const subject = `sub-${randomUUID()}`;
      await insertExternalIdentity({ userId: user.id, subject });

      await expect(find(subject)).resolves.toBe(user.id);
    });
  });

  describe('schema (AC-6, GOOG-AC-10)', () => {
    it('has exactly the six columns and no token column', async () => {
      const result = await db().query<{ column_name: string }>(
        `SELECT column_name FROM information_schema.columns
          WHERE table_schema = 'app' AND table_name = 'external_identities'
          ORDER BY column_name`,
      );

      expect(result.rows.map((row) => row.column_name)).toEqual(
        [
          'id',
          'user_id',
          'provider',
          'subject',
          'email_at_link',
          'linked_at',
        ].sort(),
      );
    });

    it('keeps both unique indexes and a RESTRICT foreign key to users', async () => {
      const indexes = await db().query<{ indexname: string }>(
        `SELECT indexname FROM pg_indexes
          WHERE schemaname = 'app' AND tablename = 'external_identities'`,
      );
      const foreignKeys = await db().query<{ delete_rule: string }>(
        `SELECT rc.delete_rule
           FROM information_schema.referential_constraints rc
           JOIN information_schema.table_constraints tc
             ON tc.constraint_name = rc.constraint_name
            AND tc.constraint_schema = rc.constraint_schema
          WHERE tc.table_schema = 'app' AND tc.table_name = 'external_identities'`,
      );

      expect(indexes.rows.map((row) => row.indexname)).toEqual(
        expect.arrayContaining([
          'external_identities_provider_subject_key',
          'external_identities_user_id_provider_key',
        ]),
      );
      expect(foreignKeys.rows).toEqual([{ delete_rule: 'RESTRICT' }]);
    });
  });
});
