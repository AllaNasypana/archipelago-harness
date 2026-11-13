import { IdentityConfigError, parseIdentityConfig } from './identity-config.js';

const SECRET = 'a'.repeat(32);
const valid = { JWT_ACCESS_SECRET: SECRET };

describe('parseIdentityConfig', () => {
  it('applies the defaults (AC-1)', () => {
    expect(parseIdentityConfig(valid)).toEqual({
      jwtAccessSecret: SECRET,
      jwtAccessTtlSeconds: 900,
      passwordHash: { memoryKib: 19456, timeCost: 2, parallelism: 1 },
    });
  });

  it('reads explicit values (AC-1)', () => {
    const config = parseIdentityConfig({
      ...valid,
      JWT_ACCESS_TTL_SECONDS: '60',
      PASSWORD_HASH_MEMORY_KIB: '8192',
      PASSWORD_HASH_TIME_COST: '3',
      PASSWORD_HASH_PARALLELISM: '4',
    });

    expect(config.jwtAccessTtlSeconds).toBe(60);
    expect(config.passwordHash).toEqual({
      memoryKib: 8192,
      timeCost: 3,
      parallelism: 4,
    });
  });

  it('accepts a secret of exactly 32 bytes, counting bytes not characters (AC-1)', () => {
    const multibyte = 'é'.repeat(16);

    expect(Buffer.byteLength(multibyte)).toBe(32);
    expect(parseIdentityConfig({ JWT_ACCESS_SECRET: multibyte })).toMatchObject(
      {
        jwtAccessSecret: multibyte,
      },
    );
  });

  it.each([
    ['missing', undefined],
    ['31 bytes', 'a'.repeat(31)],
    ['31 bytes with a multibyte character', `${'é'.repeat(15)}a`],
  ])('refuses a secret that is %s (AC-1)', (_name, secret) => {
    expect(() => parseIdentityConfig({ JWT_ACCESS_SECRET: secret })).toThrow(
      IdentityConfigError,
    );
  });

  it.each([
    'JWT_ACCESS_TTL_SECONDS',
    'PASSWORD_HASH_MEMORY_KIB',
    'PASSWORD_HASH_TIME_COST',
    'PASSWORD_HASH_PARALLELISM',
  ])('refuses a non-positive-integer %s (AC-1)', (key) => {
    for (const value of ['0', '-1', '1.5', 'abc']) {
      expect(() => parseIdentityConfig({ ...valid, [key]: value })).toThrow(
        IdentityConfigError,
      );
    }
  });

  it('never puts the secret in the error message (AGENTS.md §7)', () => {
    const secret = 'short-secret-value';

    let message = '';
    try {
      parseIdentityConfig({ JWT_ACCESS_SECRET: secret });
    } catch (error) {
      expect(error).toBeInstanceOf(IdentityConfigError);
      message = (error as Error).message;
    }

    expect(message).not.toBe('');
    expect(message).not.toContain(secret);
  });
});
