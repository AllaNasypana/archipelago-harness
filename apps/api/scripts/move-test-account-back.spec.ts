import pg from 'pg';
import { runCommand } from './move-test-account-back.js';

const URL_OK = 'postgresql://app_user:pw@localhost:5432/archipelago';
const E1 = 'NODE_ENV must not be production';
const E2 = 'DATABASE_URL is missing or not a valid URL';
const E3 = 'the database host must be loopback';
const E4 = 'the database must be archipelago or archipelago_test';
const E5 = 'usage: <email> <weeks>, weeks a whole number from 1 to 52';
const E9 = 'the move failed (Error, ECONNREFUSED)';
const ARGS = ['person@example.com', '1'];

interface Env {
  NODE_ENV?: string;
  DATABASE_URL?: string;
  PGHOST?: string;
  PGDATABASE?: string;
}

const url = (authority: string, rest = '/archipelago') =>
  `postgresql://app_user:pw@${authority}${rest}`;

describe('move-test-account-back guard (US-00-41-api)', () => {
  const connect = vi.fn();

  beforeEach(() => {
    connect.mockReset().mockImplementation(() =>
      Promise.reject(
        Object.assign(new Error('secret-driver-message'), {
          code: 'ECONNREFUSED',
        }),
      ),
    );
    vi.spyOn(pg.Client.prototype, 'connect').mockImplementation(
      connect as never,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  const run = (env: Env, args: readonly string[]) => {
    const values: Env = { NODE_ENV: 'test', DATABASE_URL: URL_OK, ...env };
    for (const name of [
      'NODE_ENV',
      'DATABASE_URL',
      'PGHOST',
      'PGDATABASE',
    ] as const) {
      vi.stubEnv(name, values[name]);
    }
    return runCommand(args);
  };

  const refused = async (env: Env, args: readonly string[], line: string) => {
    expect(await run(env, args)).toEqual({ exitCode: 1, line });
    expect(connect).not.toHaveBeenCalled();
  };

  it.each<[string, Env, string]>([
    ['E1 production', { NODE_ENV: 'production' }, E1],
    ['E2 missing URL', { DATABASE_URL: undefined }, E2],
    ['E2 empty URL', { DATABASE_URL: '' }, E2],
    ['E2 not a URL', { DATABASE_URL: 'foo' }, E2],
    [
      'E2 malformed escape',
      { DATABASE_URL: 'postgresql://u:%E0%A4@localhost/archipelago' },
      E2,
    ],
    ['E3 remote name', { DATABASE_URL: url('db.example.com:5432') }, E3],
    [
      'E3 host from ?host=',
      { DATABASE_URL: `${URL_OK}?host=db.example.com` },
      E3,
    ],
    [
      'E3 socket path',
      { DATABASE_URL: `${URL_OK}?host=/var/run/postgresql` },
      E3,
    ],
    [
      'E3 PGHOST',
      { DATABASE_URL: 'postgresql:///archipelago', PGHOST: 'db.example.com' },
      E3,
    ],
    [
      'E4 other database',
      { DATABASE_URL: url('localhost:5432', '/other') },
      E4,
    ],
    [
      'E4 PGDATABASE',
      { DATABASE_URL: url('localhost:5432', ''), PGDATABASE: 'other' },
      E4,
    ],
  ])(
    'refuses before connecting and names the check: %s (AC-4)',
    async (_name, env, line) => {
      await refused(env, ARGS, line);
    },
  );

  it.each<[string, Env]>([
    ['localhost and archipelago', {}],
    ['127.0.0.1', { DATABASE_URL: url('127.0.0.1:5432') }],
    ['::1', { DATABASE_URL: url('[::1]:5432') }],
    [
      'archipelago_test',
      { DATABASE_URL: url('localhost:5432', '/archipelago_test') },
    ],
    [
      'PGHOST',
      { DATABASE_URL: 'postgresql:///archipelago', PGHOST: 'localhost' },
    ],
  ])(
    'goes on to connect for %s and reports E9 without the driver text (AC-4)',
    async (_n, env) => {
      expect(await run(env, ARGS)).toEqual({ exitCode: 1, line: E9 });
      expect(connect).toHaveBeenCalled();
    },
  );

  it('keeps a SQLSTATE that starts with a digit in the E9 line (AC-4)', async () => {
    connect.mockImplementation(() =>
      Promise.reject(
        Object.assign(new Error('secret-driver-message'), { code: '55P03' }),
      ),
    );

    expect(await run({}, ARGS)).toEqual({
      exitCode: 1,
      line: 'the move failed (Error, 55P03)',
    });
  });

  it.each(['1', '52'])('accepts weeks %s (AC-5)', async (weeks) => {
    expect(await run({}, ['person@example.com', weeks])).toEqual({
      exitCode: 1,
      line: E9,
    });
    expect(connect).toHaveBeenCalled();
  });

  it.each<[string, string[]]>([
    ...['0', '53', '-1', '1.5', '1e1', '02', 'two', ''].map(
      (weeks): [string, string[]] => [
        `weeks "${weeks}"`,
        ['person@example.com', weeks],
      ],
    ),
    ['an empty email', ['', '1']],
    ['a blank email', ['   ', '1']],
    ['no arguments', []],
    ['a missing argument', ['person@example.com']],
    ['a third argument', ['person@example.com', '1', '1']],
  ])('refuses %s with the usage line (AC-5)', async (_name, args) => {
    await refused({}, args, E5);
  });

  it.each<[string, Env, string[], string]>([
    [
      'E1 before E2',
      { NODE_ENV: 'production', DATABASE_URL: undefined },
      [],
      E1,
    ],
    ['E2 before E5', { DATABASE_URL: undefined }, [], E2],
    ['E3 before E4', { DATABASE_URL: url('db.example.com', '/other') }, [], E3],
    ['E4 before E5', { DATABASE_URL: url('localhost', '/other') }, [], E4],
  ])(
    'reports the first failing check: %s (AC-4, AC-5)',
    async (_name, env, args, line) => {
      await refused(env, args, line);
    },
  );
});
