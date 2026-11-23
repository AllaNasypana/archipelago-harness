import { IdentityConfigError, parseIdentityConfig } from './identity-config.js';

const SECRET = 'a'.repeat(32);
const THROTTLE_SECRET = 'b'.repeat(32);
const valid = {
  JWT_ACCESS_SECRET: SECRET,
  THROTTLE_KEY_SECRET: THROTTLE_SECRET,
  WEB_BASE_URL: 'https://app.example.com',
};

/** `registrationThrottle` joins `IdentityConfig` in IMPLEMENTATION (US-01-03-api plan #16). */
const registrationOf = (config: object): unknown =>
  (config as { registrationThrottle?: unknown }).registrationThrottle;

describe('parseIdentityConfig', () => {
  it('applies the defaults (AC-1)', () => {
    expect(parseIdentityConfig(valid)).toEqual({
      jwtAccessSecret: SECRET,
      jwtAccessTtlSeconds: 900,
      passwordHash: { memoryKib: 19456, timeCost: 2, parallelism: 1 },
      throttleKeySecret: THROTTLE_SECRET,
      webBaseUrl: 'https://app.example.com',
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
      registrationThrottle: {
        name: 'registration',
        client: {
          freeFailures: 10,
          baseWaitSeconds: 30,
          maxWaitSeconds: 900,
          counterExpirySeconds: 900,
        },
      },
      verificationResendThrottle: {
        name: 'verification_resend',
        account: {
          freeFailures: 5,
          baseWaitSeconds: 900,
          maxWaitSeconds: 3600,
          counterExpirySeconds: 3600,
        },
        client: {
          freeFailures: 20,
          baseWaitSeconds: 900,
          maxWaitSeconds: 3600,
          counterExpirySeconds: 3600,
        },
      },
      passwordResetThrottle: {
        name: 'password_reset',
        account: {
          freeFailures: 5,
          baseWaitSeconds: 900,
          maxWaitSeconds: 3600,
          counterExpirySeconds: 3600,
        },
        client: {
          freeFailures: 20,
          baseWaitSeconds: 900,
          maxWaitSeconds: 3600,
          counterExpirySeconds: 3600,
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

  describe('registration throttle (US-01-03-api AC-4, C6)', () => {
    it('declares the client scope only and reads explicit values', () => {
      const config = parseIdentityConfig({
        ...valid,
        REGISTRATION_CLIENT_FREE_FAILURES: '3',
        REGISTRATION_BASE_WAIT_SECONDS: '10',
        REGISTRATION_MAX_WAIT_SECONDS: '600',
        REGISTRATION_COUNTER_EXPIRY_SECONDS: '700',
      });

      expect(registrationOf(config)).toEqual({
        name: 'registration',
        client: {
          freeFailures: 3,
          baseWaitSeconds: 10,
          maxWaitSeconds: 600,
          counterExpirySeconds: 700,
        },
      });
      expect(registrationOf(config)).not.toHaveProperty('account');
    });

    it('does not change the sign-in policy when registration keys are set', () => {
      const config = parseIdentityConfig({
        ...valid,
        REGISTRATION_CLIENT_FREE_FAILURES: '3',
      });

      expect(config.signInThrottle.client.freeFailures).toBe(20);
      expect(config.signInThrottle.account.freeFailures).toBe(5);
    });

    it.each([
      'REGISTRATION_CLIENT_FREE_FAILURES',
      'REGISTRATION_BASE_WAIT_SECONDS',
      'REGISTRATION_MAX_WAIT_SECONDS',
      'REGISTRATION_COUNTER_EXPIRY_SECONDS',
    ])('refuses a non-positive-integer %s', (key) => {
      for (const value of ['0', '-1', '1.5', 'abc']) {
        expect(() => parseIdentityConfig({ ...valid, [key]: value })).toThrow(
          IdentityConfigError,
        );
      }
    });

    it('refuses a base wait above the max wait and accepts them equal', () => {
      expect(() =>
        parseIdentityConfig({
          ...valid,
          REGISTRATION_BASE_WAIT_SECONDS: '31',
          REGISTRATION_MAX_WAIT_SECONDS: '30',
        }),
      ).toThrow(IdentityConfigError);
      expect(() =>
        parseIdentityConfig({
          ...valid,
          REGISTRATION_BASE_WAIT_SECONDS: '30',
          REGISTRATION_MAX_WAIT_SECONDS: '30',
        }),
      ).not.toThrow();
    });

    it('refuses a max wait above the counter expiry and accepts them equal', () => {
      expect(() =>
        parseIdentityConfig({
          ...valid,
          REGISTRATION_MAX_WAIT_SECONDS: '901',
          REGISTRATION_COUNTER_EXPIRY_SECONDS: '900',
        }),
      ).toThrow(IdentityConfigError);
      expect(() =>
        parseIdentityConfig({
          ...valid,
          REGISTRATION_MAX_WAIT_SECONDS: '900',
          REGISTRATION_COUNTER_EXPIRY_SECONDS: '900',
        }),
      ).not.toThrow();
    });

    it('names the registration keys, not the sign-in keys, and never a value in the message', () => {
      let message = '';
      try {
        parseIdentityConfig({ ...valid, REGISTRATION_MAX_WAIT_SECONDS: '901' });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).toContain('REGISTRATION_MAX_WAIT_SECONDS');
      expect(message).not.toContain('SIGN_IN');
      expect(message).not.toContain('901');
    });

    it('keeps the sign-in messages byte-identical', () => {
      let message = '';
      try {
        parseIdentityConfig({ ...valid, SIGN_IN_MAX_WAIT_SECONDS: '901' });
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).toBe(
        'SIGN_IN_MAX_WAIT_SECONDS must not exceed SIGN_IN_COUNTER_EXPIRY_SECONDS',
      );
    });
  });

  describe('verification resend throttle (US-01-14-api AC-3, C2)', () => {
    const resendOf = (config: object): unknown =>
      (config as { verificationResendThrottle?: unknown })
        .verificationResendThrottle;

    it('reads explicit values for both scopes', () => {
      const config = parseIdentityConfig({
        ...valid,
        RESEND_ACCOUNT_FREE_FAILURES: '3',
        RESEND_CLIENT_FREE_FAILURES: '10',
        RESEND_BASE_WAIT_SECONDS: '10',
        RESEND_MAX_WAIT_SECONDS: '600',
        RESEND_COUNTER_EXPIRY_SECONDS: '700',
      });

      expect(resendOf(config)).toEqual({
        name: 'verification_resend',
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

    it('leaves the sign-in and registration defaults at 30/900/900 when resend keys are set', () => {
      const config = parseIdentityConfig({
        ...valid,
        RESEND_BASE_WAIT_SECONDS: '10',
        RESEND_MAX_WAIT_SECONDS: '20',
        RESEND_COUNTER_EXPIRY_SECONDS: '30',
      });

      expect(config.signInThrottle.account).toMatchObject({
        baseWaitSeconds: 30,
        maxWaitSeconds: 900,
        counterExpirySeconds: 900,
      });
      expect(registrationOf(config)).toMatchObject({
        client: {
          baseWaitSeconds: 30,
          maxWaitSeconds: 900,
          counterExpirySeconds: 900,
        },
      });
    });

    it.each([
      'RESEND_ACCOUNT_FREE_FAILURES',
      'RESEND_CLIENT_FREE_FAILURES',
      'RESEND_BASE_WAIT_SECONDS',
      'RESEND_MAX_WAIT_SECONDS',
      'RESEND_COUNTER_EXPIRY_SECONDS',
    ])('refuses a non-positive-integer %s, naming only the variable', (key) => {
      for (const value of ['0', '-1', '1.5', 'abc']) {
        const error = errorOf(() =>
          parseIdentityConfig({ ...valid, [key]: value }),
        );
        expect(error).toBeInstanceOf(IdentityConfigError);
        expect(error.message).toBe(`${key} must be a positive integer`);
      }
    });

    it('refuses a base wait above the max wait and accepts them equal', () => {
      const error = errorOf(() =>
        parseIdentityConfig({
          ...valid,
          RESEND_BASE_WAIT_SECONDS: '3601',
          RESEND_MAX_WAIT_SECONDS: '3600',
        }),
      );
      expect(error.message).toBe(
        'RESEND_BASE_WAIT_SECONDS must not exceed RESEND_MAX_WAIT_SECONDS',
      );
      expect(() =>
        parseIdentityConfig({
          ...valid,
          RESEND_BASE_WAIT_SECONDS: '3600',
          RESEND_MAX_WAIT_SECONDS: '3600',
        }),
      ).not.toThrow();
    });

    it('refuses a max wait above the counter expiry and accepts them equal', () => {
      const error = errorOf(() =>
        parseIdentityConfig({
          ...valid,
          RESEND_MAX_WAIT_SECONDS: '3601',
          RESEND_COUNTER_EXPIRY_SECONDS: '3600',
        }),
      );
      expect(error.message).toBe(
        'RESEND_MAX_WAIT_SECONDS must not exceed RESEND_COUNTER_EXPIRY_SECONDS',
      );
      expect(() =>
        parseIdentityConfig({
          ...valid,
          RESEND_MAX_WAIT_SECONDS: '3600',
          RESEND_COUNTER_EXPIRY_SECONDS: '3600',
        }),
      ).not.toThrow();
    });

    it('never puts a value in the error message', () => {
      const error = errorOf(() =>
        parseIdentityConfig({ ...valid, RESEND_MAX_WAIT_SECONDS: '7777' }),
      );

      expect(error.message).not.toContain('7777');
    });
  });

  describe('password reset throttle (US-01-09-api AC-6)', () => {
    const resetOf = (config: object): unknown =>
      (config as { passwordResetThrottle?: unknown }).passwordResetThrottle;

    it('reads explicit values for both scopes (AC-6)', () => {
      const config = parseIdentityConfig({
        ...valid,
        RESET_ACCOUNT_FREE_FAILURES: '3',
        RESET_CLIENT_FREE_FAILURES: '10',
        RESET_BASE_WAIT_SECONDS: '10',
        RESET_MAX_WAIT_SECONDS: '600',
        RESET_COUNTER_EXPIRY_SECONDS: '700',
      });

      expect(resetOf(config)).toEqual({
        name: 'password_reset',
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

    it('leaves the sign-in, registration and resend policies unchanged when RESET keys are set (AC-6)', () => {
      const defaults = parseIdentityConfig(valid);
      const config = parseIdentityConfig({
        ...valid,
        RESET_ACCOUNT_FREE_FAILURES: '3',
        RESET_BASE_WAIT_SECONDS: '10',
        RESET_MAX_WAIT_SECONDS: '600',
        RESET_COUNTER_EXPIRY_SECONDS: '700',
      });

      expect(resetOf(config)).toMatchObject({
        account: { freeFailures: 3, counterExpirySeconds: 700 },
      });
      expect(config.signInThrottle).toEqual(defaults.signInThrottle);
      expect(registrationOf(config)).toEqual(registrationOf(defaults));
      expect(config.verificationResendThrottle).toEqual(
        defaults.verificationResendThrottle,
      );
    });

    it.each([
      'RESET_ACCOUNT_FREE_FAILURES',
      'RESET_CLIENT_FREE_FAILURES',
      'RESET_BASE_WAIT_SECONDS',
      'RESET_MAX_WAIT_SECONDS',
      'RESET_COUNTER_EXPIRY_SECONDS',
    ])(
      'refuses a non-positive-integer %s, naming only the variable (AC-6)',
      (key) => {
        for (const value of ['0', '-1', '1.5', 'abc']) {
          const error = errorOf(() =>
            parseIdentityConfig({ ...valid, [key]: value }),
          );
          expect(error).toBeInstanceOf(IdentityConfigError);
          expect(error.message).toBe(`${key} must be a positive integer`);
        }
      },
    );

    it('refuses a base wait above the max wait and a max wait above the expiry, and accepts them equal (AC-6)', () => {
      expect(
        errorOf(() =>
          parseIdentityConfig({
            ...valid,
            RESET_BASE_WAIT_SECONDS: '3601',
            RESET_MAX_WAIT_SECONDS: '3600',
          }),
        ).message,
      ).toBe('RESET_BASE_WAIT_SECONDS must not exceed RESET_MAX_WAIT_SECONDS');
      expect(
        errorOf(() =>
          parseIdentityConfig({
            ...valid,
            RESET_MAX_WAIT_SECONDS: '3601',
            RESET_COUNTER_EXPIRY_SECONDS: '3600',
          }),
        ).message,
      ).toBe(
        'RESET_MAX_WAIT_SECONDS must not exceed RESET_COUNTER_EXPIRY_SECONDS',
      );
      expect(() =>
        parseIdentityConfig({
          ...valid,
          RESET_BASE_WAIT_SECONDS: '3600',
          RESET_MAX_WAIT_SECONDS: '3600',
          RESET_COUNTER_EXPIRY_SECONDS: '3600',
        }),
      ).not.toThrow();
    });

    it('refuses a counter expiry below 60 s because the cooldown lives in the counter, naming the variable and no value (AC-5, AC-6)', () => {
      const error = errorOf(() =>
        parseIdentityConfig({
          ...valid,
          RESET_BASE_WAIT_SECONDS: '1',
          RESET_MAX_WAIT_SECONDS: '1',
          RESET_COUNTER_EXPIRY_SECONDS: '59',
        }),
      );

      expect(error).toBeInstanceOf(IdentityConfigError);
      expect(error.message).toContain('RESET_COUNTER_EXPIRY_SECONDS');
      expect(error.message).not.toContain('59');
    });

    it('accepts a counter expiry of exactly 60 s (AC-5, AC-6)', () => {
      const config = parseIdentityConfig({
        ...valid,
        RESET_BASE_WAIT_SECONDS: '1',
        RESET_MAX_WAIT_SECONDS: '1',
        RESET_COUNTER_EXPIRY_SECONDS: '60',
      });

      expect(resetOf(config)).toMatchObject({
        account: { counterExpirySeconds: 60 },
      });
    });
  });

  describe('WEB_BASE_URL (US-01-06-api AC-7)', () => {
    const parse = (value: string | undefined) =>
      parseIdentityConfig({ ...valid, WEB_BASE_URL: value });

    it.each([
      ['https://app.example.com', 'https://app.example.com'],
      ['https://app.example.com/', 'https://app.example.com'],
      ['http://localhost:3000', 'http://localhost:3000'],
      ['http://localhost', 'http://localhost'],
    ])('accepts %s and keeps only the origin (AC-7)', (value, origin) => {
      expect((parse(value) as { webBaseUrl?: string }).webBaseUrl).toBe(origin);
    });

    const MISSING = 'WEB_BASE_URL is missing';
    const INVALID = 'WEB_BASE_URL is not a valid URL';
    const SCHEME = 'WEB_BASE_URL must use https (http only for localhost)';
    const ORIGIN =
      'WEB_BASE_URL must be an origin without path, query, fragment or credentials';

    it.each([
      ['undefined', undefined, MISSING],
      ['an empty string', '', MISSING],
      ['text that is not a URL', 'not a url', INVALID],
      ['ftp://x', 'ftp://x', SCHEME],
      ['http on a public host', 'http://app.example.com', SCHEME],
      ['http on 127.0.0.1', 'http://127.0.0.1:3000', SCHEME],
      ['a path', 'https://app.example.com/web', ORIGIN],
      ['a query', 'https://app.example.com?x=1', ORIGIN],
      ['a fragment', 'https://app.example.com#f', ORIGIN],
      ['credentials', 'https://u:p@app.example.com', ORIGIN],
    ])('refuses %s with its own message (AC-7)', (_name, value, message) => {
      expect(() => parse(value)).toThrow(IdentityConfigError);
      expect(errorOf(() => parse(value)).message).toBe(message);
    });

    it.each([
      'not a url',
      'ftp://x',
      'http://app.example.com',
      'https://app.example.com/secret-path',
      'https://user:hunter2@app.example.com',
    ])('never puts the value or a cause in the error (AC-7): %s', (value) => {
      let caught: unknown;
      try {
        parse(value);
      } catch (error) {
        caught = error;
      }

      expect(caught).toBeInstanceOf(IdentityConfigError);
      expect((caught as Error).message).not.toContain(value);
      expect((caught as Error).message).not.toContain('hunter2');
      expect((caught as Error).cause).toBeUndefined();
    });
  });
});

function errorOf(attempt: () => unknown): Error {
  try {
    attempt();
  } catch (error) {
    return error as Error;
  }
  throw new Error('expected a throw');
}
