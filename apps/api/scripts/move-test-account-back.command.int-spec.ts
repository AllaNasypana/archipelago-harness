import { execFile } from 'node:child_process';
import { once } from 'node:events';
import { createServer, type AddressInfo } from 'node:net';
import { join } from 'node:path';
import {
  seedFullAccount,
  shiftDate,
  workspaceTables,
} from '../test/support/account-rows.js';
import {
  cleanIdentity,
  closeIdentityDb,
  db,
} from '../test/support/identity-fixtures.js';
import { weekContaining } from '../src/modules/weeks/domain/week.js';
import {
  MOVED_COLUMNS,
  TABLES_WITHOUT_WEEK,
} from './move-test-account-back.js';

const REPOSITORY = join(import.meta.dirname, '../../..');
const testUrl = () => new URL(process.env.DATABASE_URL!);

/** The documented call, from the repository root; a variable already set wins over `.env`. */
function command(args: string[], databaseUrl = testUrl().toString()) {
  return new Promise<{ exitCode: number; stdout: string; stderr: string }>(
    (resolve) => {
      execFile(
        'pnpm',
        [
          '--silent',
          '--filter',
          '@archipelago/api',
          'test-account:move-back',
          ...args,
        ],
        { cwd: REPOSITORY, env: { ...process.env, DATABASE_URL: databaseUrl } },
        (error, stdout, stderr) =>
          resolve({ exitCode: error ? Number(error.code) : 0, stdout, stderr }),
      );
    },
  );
}

const expectNoLeak = (
  output: { stdout: string; stderr: string },
  email: string,
) => {
  const text = (output.stdout + output.stderr).toLowerCase();
  expect(text).not.toContain(email.toLowerCase());
  expect(text).not.toContain('postgresql://');
  expect(text).not.toContain(testUrl().password.toLowerCase() + '@');
};

async function expectFailure(
  email: string,
  databaseUrl: string | undefined,
  line: string,
): Promise<void> {
  const output = await command([email, '1'], databaseUrl);

  expect(output.exitCode).toBe(1);
  expect(output.stdout).toBe('');
  expect(output.stderr).toBe(`${line}\n`);
  expectNoLeak(output, email);
}

async function closedPort(): Promise<number> {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address() as AddressInfo;
  server.close();
  await once(server, 'close');
  return port;
}

/** The tables with `workspace_id` that the command neither moves nor lists as having no week. */
async function unlisted(tables: Promise<string[]>): Promise<string[]> {
  const listed = new Set([
    ...Object.keys(MOVED_COLUMNS),
    ...TABLES_WITHOUT_WEEK,
  ]);
  return (await tables).filter((table) => !listed.has(table));
}

describe('test-account:move-back (integration, US-00-41-api)', () => {
  afterEach(cleanIdentity);
  afterAll(closeIdentityDb);

  describe('the documented call', () => {
    it('moves the account and prints one line of JSON without the email (AC-4, AC-6)', async () => {
      const current = weekContaining(new Date(), 'UTC');
      const account = await seedFullAccount({ firstWeek: current });

      const output = await command([account.email, '1']);

      expect({ exitCode: output.exitCode, stderr: output.stderr }).toEqual({
        exitCode: 0,
        stderr: '',
      });
      expect(output.stdout).toMatch(/^\{.+\}\n$/);
      expect(JSON.parse(output.stdout)).toEqual({
        firstWeekStart: shiftDate(current, -7),
        moved: {
          projects: 2,
          goals: 2,
          goalTransitions: 1,
          progressEvents: 2,
          contributions: 1,
          plans: 1,
          planVersions: 2,
        },
      });
      expectNoLeak(output, account.email);
    }, 30_000);

    it('exits 1 with the E3 line for a remote host (AC-4, AC-6)', async () => {
      const url = testUrl();
      url.hostname = 'db.example.com';

      await expectFailure(
        'nobody@example.com',
        url.toString(),
        'the database host must be loopback',
      );
    }, 30_000);

    it('exits 1 with the E6 line for an unknown email (AC-4, AC-6)', async () => {
      await expectFailure(
        'nobody@example.com',
        undefined,
        'no account has this email',
      );
    }, 30_000);

    it('exits 1 with class and code only when nothing listens (AC-4, AC-6)', async () => {
      const url = testUrl();
      url.hostname = '127.0.0.1';
      url.port = String(await closedPort());

      await expectFailure(
        'nobody@example.com',
        url.toString(),
        'the move failed (Error, ECONNREFUSED)',
      );
    }, 30_000);
  });

  describe('tables with workspace_id', () => {
    it('are all either moved or listed as having no week (AC-7)', async () => {
      expect(await unlisted(workspaceTables())).toEqual([]);
      const listed = [...Object.keys(MOVED_COLUMNS), ...TABLES_WITHOUT_WEEK];
      expect(listed.toSorted()).toEqual(await workspaceTables());
    });

    it('names a new table that is in neither list (AC-7)', async () => {
      const client = await db().connect();
      try {
        await client.query('BEGIN');
        await client.query('CREATE TABLE app.zz_probe (workspace_id uuid)');

        expect(await unlisted(workspaceTables(client))).toEqual(['zz_probe']);
      } finally {
        await client.query('ROLLBACK');
        client.release();
      }
    });
  });
});
