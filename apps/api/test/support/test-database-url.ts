export const TEST_DATABASE_NAME = 'archipelago_test';

// Messages never contain the URL or the password (AGENTS.md §7).
function parse(env: Record<string, string | undefined>): URL {
  const url = env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is missing');
  try {
    return new URL(url);
  } catch {
    throw new Error('DATABASE_URL is not a valid URL');
  }
}

const databaseName = (url: URL): string => url.pathname.replace(/^\//, '');

/** The dev URL with only the database replaced; never falls back to the dev database. */
export function testDatabaseUrl(
  env: Record<string, string | undefined>,
): string {
  const url = parse(env);
  if (databaseName(url) === TEST_DATABASE_NAME) {
    throw new Error(
      'DATABASE_URL already names the test database; it must be the dev database',
    );
  }
  url.pathname = `/${TEST_DATABASE_NAME}`;
  return url.toString();
}

export function assertTestDatabase(
  env: Record<string, string | undefined>,
): void {
  if (databaseName(parse(env)) !== TEST_DATABASE_NAME) {
    throw new Error(`DATABASE_URL must name ${TEST_DATABASE_NAME} in tests`);
  }
}
