import { parseDatabaseConfig } from '../../src/infrastructure/database/database-config.js';
import { assertTestDatabase, testDatabaseUrl } from './test-database-url.js';

// Test-infrastructure guard (plan row 28): keeps the integration tests off the dev database.
const DEV_URL =
  'postgresql://app_user:pw@localhost:5432/archipelago?schema=app';

function failureOf(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    return error as Error;
  }
  throw new Error('expected a failure');
}

describe('testDatabaseUrl', () => {
  it('replaces only the database name', () => {
    const url = new URL(testDatabaseUrl({ DATABASE_URL: DEV_URL }));

    expect(url.pathname).toBe('/archipelago_test');
    expect(url.username).toBe('app_user');
    expect(url.password).toBe('pw');
    expect(url.host).toBe('localhost:5432');
    expect(url.searchParams.get('schema')).toBe('app');
  });

  it('gives a URL parseDatabaseConfig accepts', () => {
    expect(() =>
      parseDatabaseConfig({
        DATABASE_URL: testDatabaseUrl({ DATABASE_URL: DEV_URL }),
      }),
    ).not.toThrow();
  });

  it.each([
    ['a missing DATABASE_URL', undefined],
    ['an invalid URL', 'not a url pw'],
    [
      'a URL that already names the test database',
      'postgresql://app_user:pw@localhost:5432/archipelago_test?schema=app',
    ],
  ])('throws on %s without echoing the URL or password', (_name, value) => {
    const error = failureOf(() => testDatabaseUrl({ DATABASE_URL: value }));

    expect(error.message).toMatch(/DATABASE_URL/);
    expect(error.message).not.toContain('pw');
    expect(error.message).not.toContain('localhost');
  });
});

describe('assertTestDatabase', () => {
  it('passes for archipelago_test', () => {
    expect(() =>
      assertTestDatabase({
        DATABASE_URL:
          'postgresql://app_user:pw@localhost:5432/archipelago_test?schema=app',
      }),
    ).not.toThrow();
  });

  it.each([['archipelago'], ['archipelago_test_2']])(
    'throws for %s',
    (name) => {
      const error = failureOf(() =>
        assertTestDatabase({
          DATABASE_URL: `postgresql://app_user:pw@localhost:5432/${name}?schema=app`,
        }),
      );

      expect(error.message).toMatch(/DATABASE_URL/);
      expect(error.message).not.toContain('pw');
    },
  );
});
