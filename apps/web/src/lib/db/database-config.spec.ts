// @vitest-environment node
import { parseDatabaseConfig, pgSettings } from './database-config';

const OK = 'postgresql://bff_user:secret-pw@db.internal:5432/archipelago?schema=bff';

function messageOf(value: string | undefined): string {
  try {
    parseDatabaseConfig({ DATABASE_URL: value });
  } catch (error) {
    return (error as Error).message;
  }
  return '';
}

describe('parseDatabaseConfig', () => {
  it('accepts bff_user with schema=bff (AC-1)', () => {
    expect(parseDatabaseConfig({ DATABASE_URL: OK })).toEqual({
      url: OK,
      user: 'bff_user',
      schema: 'bff',
    });
  });

  it.each([
    ['a missing value', undefined],
    ['an invalid URL', 'not a url secret-pw'],
    ['another user', 'postgresql://app_user:secret-pw@db.internal:5432/archipelago?schema=bff'],
    ['schema=app', 'postgresql://bff_user:secret-pw@db.internal:5432/archipelago?schema=app'],
    ['no schema', 'postgresql://bff_user:secret-pw@db.internal:5432/archipelago'],
  ])('rejects %s, naming DATABASE_URL and never the password or host (AC-1)', (_name, value) => {
    const message = messageOf(value);

    expect(message).toMatch(/DATABASE_URL/);
    expect(message).not.toContain('secret-pw');
    expect(message).not.toContain('db.internal');
  });
});

describe('pgSettings', () => {
  it('sets search_path=bff and the adapter schema bff (AC-1)', () => {
    const settings = pgSettings(parseDatabaseConfig({ DATABASE_URL: OK }));

    expect(settings.poolConfig.options).toBe('-c search_path=bff');
    expect(settings.adapterOptions).toEqual({ schema: 'bff' });
  });
});
