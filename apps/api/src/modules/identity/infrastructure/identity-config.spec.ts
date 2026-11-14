import { IdentityConfigError, parseIdentityConfig } from './identity-config.js';

const SECRET = 'a'.repeat(32);
const THROTTLE_SECRET = 'b'.repeat(32);
const valid = {
  JWT_ACCESS_SECRET: SECRET,
  THROTTLE_KEY_SECRET: THROTTLE_SECRET,
};

describe('parseIdentityConfig', () => {
  it('applies the defaults (AC-1)', () => {
    expect(parseIdentityConfig(valid)).toEqual({
      jwtAccessSecret: SECRET,
      jwtAccessTtlSeconds: 900,
      passwordHash: { memoryKib: 19456, timeCost: 2, parallelism: 1 },
      throttleKeySecret: THROTTLE_SECRET,
      signInThrottle: {
        name: 'sign_in',
        account: {
          freeFailures: 5,
          baseWaitSeconds: 30,
          maxWaitSeconds: 900,
          counterExpirySeconds: 900,
        },
        client: {
          freeFailures: 20,
          baseWaitSeconds: 30,
          maxWaitSeconds: 900,
          counterExpirySeconds: 900,
        },
      },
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
    expect(
      parseIdentityConfig({ ...valid, JWT_ACCESS_SECRET: multibyte }),
    ).toMatchObject({
      jwtAccessSecret: multibyte,
    });
  });

  it.each([
    ['missing', undefined],
    ['31 bytes', 'a'.repeat(31)],
    ['31 bytes with a multibyte character', `${'é'.repeat(15)}a`],
  ])('refuses a secret that is %s (AC-1)', (_name, secret) => {
    expect(() =>
      parseIdentityConfig({ ...valid, JWT_ACCESS_SECRET: secret }),
    ).toThrow(IdentityConfigError);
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
      parseIdentityConfig({ ...valid, JWT_ACCESS_SECRET: secret });
    } catch (error) {
      expect(error).toBeInstanceOf(IdentityConfigError);
      message = (error as Error).message;
    }

    expect(message).not.toBe('');
    expect(message).not.toContain(secret);
  });
  describe('sign-in throttle (US-01-12-api)', () => {
    it('reads explicit values for both scopes (AC-1, AC-2)', () => {
      const config = parseIdentityConfig({
        ...valid,
        SIGN_IN_ACCOUNT_FREE_FAILURES: '3',
        SIGN_IN_CLIENT_FREE_FAILURES: '10',
        SIGN_IN_BASE_WAIT_SECONDS: '10',
        SIGN_IN_MAX_WAIT_SECONDS: '600',
        SIGN_IN_COUNTER_EXPIRY_SECONDS: '700',
      });

      expect(config.signInThrottle).toEqual({
        name: 'sign_in',
        account: {
          freeFailures: 3,
          baseWaitSeconds: 10,
          maxWaitSeconds: 600,
          counterExpirySeconds: 700,
        },
        client: {
          freeFailures: 10,
          baseWaitSeconds: 10,
          maxWaitSeconds: 600,
          counterExpirySeconds: 700,
        },
      });
    });

    it.each([
      ['missing', undefined],
      ['31 bytes', 'a'.repeat(31)],
      ['31 bytes with a multibyte character', `${'é'.repeat(15)}a`],
    ])('refuses a THROTTLE_KEY_SECRET that is %s (A4, C4)', (_name, secret) => {
      expect(() =>
        parseIdentityConfig({ ...valid, THROTTLE_KEY_SECRET: secret }),
      ).toThrow(IdentityConfigError);
    });

    it('accepts a THROTTLE_KEY_SECRET of exactly 32 bytes, counting bytes not characters (A4)', () => {
      const multibyte = 'é'.repeat(16);

      expect(Buffer.byteLength(multibyte)).toBe(32);
      expect(
        parseIdentityConfig({ ...valid, THROTTLE_KEY_SECRET: multibyte })
          .throttleKeySecret,
      ).toBe(multibyte);
    });

    it('does not reuse the JWT secret as the throttle secret (A4)', () => {
      expect(() => parseIdentityConfig({ JWT_ACCESS_SECRET: SECRET })).toThrow(
        IdentityConfigError,
      );
    });

    it.each([
      'SIGN_IN_ACCOUNT_FREE_FAILURES',
      'SIGN_IN_CLIENT_FREE_FAILURES',
      'SIGN_IN_BASE_WAIT_SECONDS',
      'SIGN_IN_MAX_WAIT_SECONDS',
      'SIGN_IN_COUNTER_EXPIRY_SECONDS',
    ])('refuses a non-positive-integer %s (AC-1)', (key) => {
      for (const value of ['0', '-1', '1.5', 'abc']) {
        expect(() => parseIdentityConfig({ ...valid, [key]: value })).toThrow(
          IdentityConfigError,
        );
      }
    });

    it('accepts a max wait equal to the counter expiry and refuses one above it (F3)', () => {
      expect(() =>
        parseIdentityConfig({
          ...valid,
          SIGN_IN_MAX_WAIT_SECONDS: '900',
          SIGN_IN_COUNTER_EXPIRY_SECONDS: '900',
        }),
      ).not.toThrow();
      expect(() =>
        parseIdentityConfig({
          ...valid,
          SIGN_IN_MAX_WAIT_SECONDS: '901',
          SIGN_IN_COUNTER_EXPIRY_SECONDS: '900',
        }),
      ).toThrow(IdentityConfigError);
    });

    it('refuses a base wait above the max wait and accepts them equal (F3)', () => {
      expect(() =>
        parseIdentityConfig({
          ...valid,
          SIGN_IN_BASE_WAIT_SECONDS: '31',
          SIGN_IN_MAX_WAIT_SECONDS: '30',
        }),
      ).toThrow(IdentityConfigError);
      expect(() =>
        parseIdentityConfig({
          ...valid,
          SIGN_IN_BASE_WAIT_SECONDS: '30',
          SIGN_IN_MAX_WAIT_SECONDS: '30',
        }),
      ).not.toThrow();
    });

    it('never puts a secret or a value in the error message (AGENTS.md §7)', () => {
      const secret = 'short-throttle-secret';
      const messages: string[] = [];
      for (const env of [
        { ...valid, THROTTLE_KEY_SECRET: secret },
        { ...valid, SIGN_IN_MAX_WAIT_SECONDS: '901' },
      ]) {
        try {
          parseIdentityConfig(env);
        } catch (error) {
          messages.push((error as Error).message);
        }
      }

      expect(messages).toHaveLength(2);
      for (const message of messages) {
        expect(message).not.toContain(secret);
        expect(message).not.toContain('901');
      }
    });
  });
});
