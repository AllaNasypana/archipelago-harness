import { FakeClock } from '../../../../test/support/fake-clock.js';
import {
  FakeGoogleIdentityProvider,
  GOOGLE_CODE,
  GOOGLE_CODE_VERIFIER,
  GOOGLE_NONCE,
  googleClaims,
} from '../../../../test/support/fake-google-identity-provider.js';
import {
  FakeAccessTokenIssuer,
  FakeAccountRepository,
  FakeAttemptCounterRepository,
  FakeEmailVerificationRepository,
  FakeExternalIdentityRepository,
  FakeRefreshTokenGenerator,
  FakeSessionRepository,
  FakeThrottleKeyHasher,
  PassThroughUnitOfWork,
  type CallLog,
} from '../../../../test/support/identity-fakes.js';
import { GOOGLE_SIGN_IN_TEST_POLICY } from '../../../../test/support/throttle-policy.js';
import type { CounterState } from '../domain/attempt-counter.js';
import {
  EmailAlreadyRegisteredError,
  GoogleSignInFailedError,
  ThrottledError,
} from '../domain/errors.js';
import { newSessionTimes } from '../domain/session-lifetime.js';
import type { CounterKey } from './attempt-counter-repository.js';
import { AttemptThrottle } from './attempt-throttle.js';
import { GoogleSignIn } from './google-sign-in.js';

const NOW = new Date('2026-01-01T00:00:00.000Z');
const at = (ms: number): Date => new Date(NOW.getTime() + ms);
const CLIENT = '203.0.113.7';
const CLIENT_KEY: CounterKey = {
  policy: 'google_sign_in',
  scope: 'client',
  keyHash: `h:${CLIENT}`,
};
const TX = { kind: 'transaction' } as const;
const BEGIN = {
  code: GOOGLE_CODE,
  codeVerifier: GOOGLE_CODE_VERIFIER,
  nonce: GOOGLE_NONCE,
  clientKey: CLIENT,
};
const counter = (overrides: Partial<CounterState> = {}): CounterState => ({
  failureCount: 0,
  lastFailureAt: NOW,
  waitUntil: NOW,
  expiresAt: at(900_000),
  ...overrides,
});

function setup() {
  const log: CallLog = [];
  const accounts = new FakeAccountRepository(log);
  const identities = new FakeExternalIdentityRepository(log);
  const sessions = new FakeSessionRepository(log);
  const verifications = new FakeEmailVerificationRepository(log);
  const provider = new FakeGoogleIdentityProvider();
  const tokens = new FakeAccessTokenIssuer(log);
  const counters = new FakeAttemptCounterRepository(log);
  const unitOfWork = new PassThroughUnitOfWork(log);
  const google = new GoogleSignIn(
    new FakeClock(NOW),
    accounts,
    identities,
    sessions,
    verifications,
    provider,
    tokens,
    new FakeRefreshTokenGenerator(),
    new AttemptThrottle(unitOfWork, counters, new FakeThrottleKeyHasher()),
    GOOGLE_SIGN_IN_TEST_POLICY,
  );
  return {
    log,
    accounts,
    identities,
    sessions,
    verifications,
    provider,
    tokens,
    counters,
    google,
  };
}

/** The error a promise rejects with; a stub's plain `Error` then fails the callers' `instanceof`. */
async function rejection(attempt: Promise<unknown>): Promise<unknown> {
  return attempt.then(
    () => {
      throw new Error('expected a rejection');
    },
    (caught: unknown) => caught,
  );
}

async function expectRefusal(attempt: Promise<unknown>, reason: string) {
  const error = await rejection(attempt);
  expect(error).toBeInstanceOf(GoogleSignInFailedError);
  expect(error).toMatchObject({ code: 'google_sign_in_failed', reason });
  return error;
}

describe('GoogleSignIn.begin (AC-5, AC-3)', () => {
  it('reserves the client counter, then calls Google with the code and verifier only (AC-5)', async () => {
    const { provider, counters, google } = setup();
    let failuresWhenCalled: number | undefined;
    provider.claims = () => {
      failuresWhenCalled = counters.row(CLIENT_KEY)?.failureCount;
      return googleClaims();
    };

    await google.begin(BEGIN);

    expect(failuresWhenCalled).toBe(1);
    expect(provider.calls).toEqual([
      { code: GOOGLE_CODE, codeVerifier: GOOGLE_CODE_VERIFIER },
    ]);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('refuses a throttled client before Google is called (AC-5)', async () => {
    const { provider, counters, google } = setup();
    counters.seed(
      CLIENT_KEY,
      counter({ failureCount: 11, waitUntil: at(60_000) }),
    );

    const error = await rejection(google.begin(BEGIN));

    expect(error).toBeInstanceOf(ThrottledError);
    expect(error).toMatchObject({ scope: 'client', retryAfterSeconds: 60 });
    expect(provider.calls).toEqual([]);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 11 });
  });

  it.each([['exchange_failed'], ['id_token_invalid']] as const)(
    'keeps the reservation when Google refuses with %s (AC-5)',
    async (reason) => {
      const { provider, counters, google } = setup();
      const refusal = new GoogleSignInFailedError(reason);
      provider.failure = refusal;

      const error = await rejection(google.begin(BEGIN));

      expect(error).toBe(refusal);
      expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    },
  );

  it('keeps the reservation and answers nonce_mismatch when the nonce differs (AC-3, AC-5)', async () => {
    const { provider, counters, google } = setup();
    provider.claims = googleClaims({ nonce: 'another-nonce-0123456789' });

    await expectRefusal(google.begin(BEGIN), 'nonce_mismatch');

    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('keeps the reservation and answers id_token_invalid when the sub is missing (AC-3, AC-5)', async () => {
    const { provider, counters, google } = setup();
    provider.claims = googleClaims({ sub: undefined });

    await expectRefusal(google.begin(BEGIN), 'id_token_invalid');

    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('releases the reservation and rethrows an unexpected provider error (AC-5)', async () => {
    const { provider, counters, google } = setup();
    const unexpected = new Error('provider crashed');
    provider.failure = unexpected;

    const error = await rejection(google.begin(BEGIN));

    expect(error).toBe(unexpected);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
  });
});

describe('GoogleSignIn.signInKnown (AC-1, AC-5, GOOG-05, GOOG-06, ADR-010)', () => {
  const KNOWN_SUB = 'known-sub';

  async function pendingFor(
    s: ReturnType<typeof setup>,
    overrides: Parameters<typeof googleClaims>[0] = {},
  ) {
    s.provider.claims = googleClaims({ sub: KNOWN_SUB, ...overrides });
    const pending = await s.google.begin(BEGIN);
    s.log.length = 0;
    return pending;
  }

  it('answers null for an unknown sub and writes nothing (AC-1)', async () => {
    const s = setup();
    const pending = await pendingFor(s);

    const result = await s.google.signInKnown(pending, NOW, TX);

    expect(result).toBeNull();
    expect(s.log).toEqual(['findUserIdBySubject']);
    expect(s.identities.lookups).toEqual([
      { provider: 'GOOGLE', subject: KNOWN_SUB, tx: TX },
    ]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('bumps the generation, revokes the open sessions, creates the session and clears the throttle, in that order (AC-1, AC-5)', async () => {
    const s = setup();
    s.identities.known.set(KNOWN_SUB, 'user-9');
    s.accounts.nextOwnGeneration = 7;
    const pending = await pendingFor(s);

    const result = await s.google.signInKnown(pending, NOW, TX);

    expect(s.log).toEqual([
      'findUserIdBySubject',
      'advanceOf',
      'revokeOpen',
      'create',
      'counter.lockById',
      'counter.save',
    ]);
    expect(s.accounts.ownAdvances).toEqual([{ userId: 'user-9', tx: TX }]);
    expect(s.sessions.revoked).toEqual([{ userId: 'user-9', now: NOW }]);
    expect(s.sessions.created).toEqual([
      {
        userId: 'user-9',
        generation: 7,
        refreshTokenHash: 'refresh-hash',
        ...newSessionTimes(NOW),
      },
    ]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
    expect(result).toEqual({
      userId: 'user-9',
      session: {
        sessionId: 'session-1',
        generation: 7,
        refreshToken: 'refresh-token',
        times: newSessionTimes(NOW),
      },
    });
  });

  it('signs in whatever email_verified and the email say, and never writes email or name (AC-1, GOOG-05)', async () => {
    const s = setup();
    s.identities.known.set(KNOWN_SUB, 'user-9');
    const pending = await pendingFor(s, {
      email_verified: false,
      email: undefined,
      name: 'Someone Else',
    });

    const result = await s.google.signInKnown(pending, NOW, TX);

    expect(result).toMatchObject({ userId: 'user-9' });
    expect(s.accounts.inserted).toEqual([]);
    expect(s.identities.inserted).toEqual([]);
  });
});

describe('GoogleSignIn.link (US-01-17-api AC-1, AC-2, AC-4, ADR-002 §3, ADR-010)', () => {
  const SUB = 'link-sub';
  const EMAIL = 'ada@example.com';
  const VERIFIED_AT = new Date('2025-12-01T00:00:00.000Z');

  async function pendingFor(
    s: ReturnType<typeof setup>,
    overrides: Parameters<typeof googleClaims>[0] = {},
  ) {
    s.provider.claims = googleClaims({
      sub: SUB,
      email: '  Ada@Example.COM ',
      ...overrides,
    });
    const pending = await s.google.begin(BEGIN);
    s.log.length = 0;
    return pending;
  }

  it('answers null when no account has the email, and only looks it up by the normalized email (AC-1)', async () => {
    const s = setup();
    const pending = await pendingFor(s);

    const result = await s.google.link(pending, NOW, TX);

    expect(result).toBeNull();
    expect(s.log).toEqual(['lockLinkTarget']);
    expect(s.accounts.linkLocks).toEqual([EMAIL]);
    expect(s.identities.inserted).toEqual([]);
    expect(s.sessions.created).toEqual([]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('links in order: lock, identity, account update, token invalidation, session revoke, session create, throttle clear (AC-1)', async () => {
    const s = setup();
    s.accounts.linkTargets[EMAIL] = {
      userId: 'user-9',
      emailVerifiedAt: VERIFIED_AT,
    };
    const pending = await pendingFor(s);

    await s.google.link(pending, NOW, TX);

    expect(s.log).toEqual([
      'lockLinkTarget',
      'insertIdentity',
      'applyGoogleLink',
      'invalidateUnused',
      'revokeOpen',
      'create',
      'counter.lockById',
      'counter.save',
    ]);
  });

  it('stores the identity with the trimmed Google email (case kept), the sub and now, and passes one tx and one now everywhere (AC-1)', async () => {
    const s = setup();
    s.accounts.linkTargets[EMAIL] = {
      userId: 'user-9',
      emailVerifiedAt: VERIFIED_AT,
    };
    const pending = await pendingFor(s);

    await s.google.link(pending, NOW, TX);

    expect(s.identities.inserted).toEqual([
      {
        identity: {
          userId: 'user-9',
          provider: 'GOOGLE',
          subject: SUB,
          emailAtLink: 'Ada@Example.COM',
          linkedAt: NOW,
        },
        tx: TX,
      },
    ]);
    expect(s.accounts.googleLinks).toEqual([
      {
        command: { userId: 'user-9', removePassword: false, now: NOW },
        tx: TX,
      },
    ]);
    expect(s.verifications.invalidations).toEqual([
      { userId: 'user-9', now: NOW },
    ]);
    expect(s.sessions.revoked).toEqual([{ userId: 'user-9', now: NOW }]);
  });

  it('starts the session with the generation applyGoogleLink returned and clears the throttle without raising it (AC-1)', async () => {
    const s = setup();
    s.accounts.linkTargets[EMAIL] = {
      userId: 'user-9',
      emailVerifiedAt: VERIFIED_AT,
    };
    s.accounts.nextLinkGeneration = 4;
    const pending = await pendingFor(s);

    const result = await s.google.link(pending, NOW, TX);

    expect(s.sessions.created).toEqual([
      {
        userId: 'user-9',
        generation: 4,
        refreshTokenHash: 'refresh-hash',
        ...newSessionTimes(NOW),
      },
    ]);
    expect(result).toEqual({
      userId: 'user-9',
      session: {
        sessionId: 'session-1',
        generation: 4,
        refreshToken: 'refresh-token',
        times: newSessionTimes(NOW),
      },
    });
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
  });

  it.each([
    [null, true, 'an Unverified account loses its password (AC-2)'],
    [VERIFIED_AT, false, 'a Verified account keeps its password (AC-2)'],
  ])(
    'with emailVerifiedAt %j removePassword is %j: %s',
    async (emailVerifiedAt, removePassword, _why) => {
      const s = setup();
      s.accounts.linkTargets[EMAIL] = { userId: 'user-9', emailVerifiedAt };
      const pending = await pendingFor(s);

      await s.google.link(pending, NOW, TX);

      expect(s.accounts.googleLinks).toHaveLength(1);
      expect(s.accounts.googleLinks[0]!.command.removePassword).toBe(
        removePassword,
      );
    },
  );

  it.each([
    ['email_unverified', { email_verified: false }],
    ['email_unverified', { email_verified: 'true' }],
    ['email_unusable', { email: undefined }],
    ['email_unusable', { email: 'not an email' }],
  ] as const)(
    'refuses with %s before the account is looked up or anything is written (AC-4)',
    async (reason, overrides) => {
      const s = setup();
      s.accounts.linkTargets[EMAIL] = {
        userId: 'user-9',
        emailVerifiedAt: VERIFIED_AT,
      };
      const pending = await pendingFor(s, overrides);

      await expectRefusal(s.google.link(pending, NOW, TX), reason);

      expect(s.log).toEqual([]);
      expect(s.identities.inserted).toEqual([]);
      expect(s.sessions.created).toEqual([]);
      expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    },
  );

  it('passes an already_linked refusal through and writes nothing after the identity insert (AC-4)', async () => {
    const s = setup();
    s.accounts.linkTargets[EMAIL] = {
      userId: 'user-9',
      emailVerifiedAt: VERIFIED_AT,
    };
    const taken = new GoogleSignInFailedError('already_linked');
    s.identities.insertFailure = taken;
    const pending = await pendingFor(s);

    const error = await rejection(s.google.link(pending, NOW, TX));

    expect(error).toBe(taken);
    expect(s.accounts.googleLinks).toEqual([]);
    expect(s.verifications.invalidations).toEqual([]);
    expect(s.sessions.revoked).toEqual([]);
    expect(s.sessions.created).toEqual([]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });
});

describe('GoogleSignIn.create (AC-2, AC-3, AC-5)', () => {
  async function pendingFor(
    s: ReturnType<typeof setup>,
    overrides: Parameters<typeof googleClaims>[0] = {},
  ) {
    s.provider.claims = googleClaims({
      sub: 'new-sub',
      email: '  Ada@Example.COM ',
      ...overrides,
    });
    const pending = await s.google.begin(BEGIN);
    s.log.length = 0;
    return pending;
  }

  it('inserts the Verified, password-less user exactly as AC-2 states (AC-2)', async () => {
    const s = setup();
    const pending = await pendingFor(s, {
      name: 'Ada Lovelace',
    });

    await s.google.create(pending, { timeZone: 'Europe/Kyiv', now: NOW }, TX);

    expect(s.accounts.inserted).toHaveLength(1);
    expect(s.accounts.inserted[0]!.tx).toBe(TX);
    expect(s.accounts.inserted[0]!.user).toEqual({
      email: 'Ada@Example.COM',
      emailNormalized: 'ada@example.com',
      fullName: 'Ada Lovelace',
      passwordHash: null,
      emailVerifiedAt: NOW,
      termsAcceptedAt: NOW,
      verificationEmailRequestedAt: null,
      timeZone: 'Europe/Kyiv',
    });
  });

  it('builds the full name from the Google claims by the Full Name rule (AC-2)', async () => {
    const s = setup();
    const pending = await pendingFor(s, {
      name: undefined,
      given_name: 'Ada',
      family_name: 'Lovelace',
    });

    await s.google.create(pending, { timeZone: undefined, now: NOW }, TX);

    expect(s.accounts.inserted[0]!.user.fullName).toBe('Ada Lovelace');
  });

  it.each([
    ['+02:00', 'a UTC-offset form'],
    [42, 'a number'],
    [undefined, 'missing'],
    ['Foo/Bar', 'an unknown name'],
  ])('stores UTC for the time zone %j (%s) (AC-2)', async (timeZone, _why) => {
    const s = setup();
    const pending = await pendingFor(s);

    const created = await s.google.create(pending, { timeZone, now: NOW }, TX);

    expect(s.accounts.inserted[0]!.user.timeZone).toBe('UTC');
    expect(created.timeZone).toBe('UTC');
  });

  it('returns the resolved time zone it stored, for the weeks history (US-03-11-api AC-2, C2)', async () => {
    const s = setup();
    const pending = await pendingFor(s);

    const created = await s.google.create(
      pending,
      { timeZone: 'Europe/Kyiv', now: NOW },
      TX,
    );

    expect(created.timeZone).toBe('Europe/Kyiv');
    expect(created.timeZone).toBe(s.accounts.inserted[0]!.user.timeZone);
  });

  it('links the identity with the trimmed email, then creates a generation 0 session, then clears the throttle (AC-2, AC-5)', async () => {
    const s = setup();
    const pending = await pendingFor(s);

    const created = await s.google.create(
      pending,
      { timeZone: 'UTC', now: NOW },
      TX,
    );

    expect(s.log).toEqual([
      'insertUser',
      'insertIdentity',
      'create',
      'counter.lockById',
      'counter.save',
    ]);
    expect(s.identities.inserted).toEqual([
      {
        identity: {
          userId: 'user-1',
          provider: 'GOOGLE',
          subject: 'new-sub',
          emailAtLink: 'Ada@Example.COM',
          linkedAt: NOW,
        },
        tx: TX,
      },
    ]);
    expect(s.sessions.created).toEqual([
      {
        userId: 'user-1',
        generation: 0,
        refreshTokenHash: 'refresh-hash',
        ...newSessionTimes(NOW),
      },
    ]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
    expect(created).toEqual({
      userId: 'user-1',
      timeZone: 'UTC',
      session: {
        sessionId: 'session-1',
        generation: 0,
        refreshToken: 'refresh-token',
        times: newSessionTimes(NOW),
      },
    });
  });

  it('maps the registration race on the email (insert conflict) to account_exists, keeps the counted failure and writes nothing else (AC-3, AC-5)', async () => {
    const s = setup();
    s.accounts.insertFailure = new EmailAlreadyRegisteredError();
    const pending = await pendingFor(s);

    await expectRefusal(
      s.google.create(pending, { timeZone: 'UTC', now: NOW }, TX),
      'account_exists',
    );

    expect(s.identities.inserted).toEqual([]);
    expect(s.sessions.created).toEqual([]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('passes the identity unique violation through and creates no session (AC-3, AC-4)', async () => {
    const s = setup();
    const taken = new GoogleSignInFailedError('account_exists');
    s.identities.insertFailure = taken;
    const pending = await pendingFor(s);

    const error = await rejection(
      s.google.create(pending, { timeZone: 'UTC', now: NOW }, TX),
    );

    expect(error).toBe(taken);
    expect(s.sessions.created).toEqual([]);
    expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });

  it('rethrows any other insert error unchanged (AC-5)', async () => {
    const s = setup();
    const unexpected = new Error('database down');
    s.accounts.insertFailure = unexpected;
    const pending = await pendingFor(s);

    const error = await rejection(
      s.google.create(pending, { timeZone: 'UTC', now: NOW }, TX),
    );

    expect(error).toBe(unexpected);
  });

  it.each([
    ['email_unverified', { email_verified: false }],
    ['email_unverified', { email_verified: 'true' }],
    ['email_unusable', { email: undefined }],
    ['email_unusable', { email: 'not an email' }],
  ] as const)(
    'refuses with %s before anything is written (AC-3)',
    async (reason, overrides) => {
      const s = setup();
      const pending = await pendingFor(s, overrides);

      await expectRefusal(
        s.google.create(pending, { timeZone: 'UTC', now: NOW }, TX),
        reason,
      );

      expect(s.accounts.inserted).toEqual([]);
      expect(s.identities.inserted).toEqual([]);
      expect(s.sessions.created).toEqual([]);
      expect(s.counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
    },
  );
});

describe('GoogleSignIn.issueCredentials (AC-1, AC-2, ADR-010)', () => {
  const times = newSessionTimes(NOW);

  it.each([[0], [7]])(
    'issues the access token with the session generation %i, not a constant (AC-1, AC-2)',
    async (generation) => {
      const { tokens, google } = setup();

      const credentials = await google.issueCredentials(
        {
          userId: 'user-1',
          session: {
            sessionId: 'session-1',
            generation,
            refreshToken: 'refresh-token',
            times,
          },
        },
        NOW,
      );

      expect(tokens.issued).toEqual([
        {
          claims: { userId: 'user-1', sessionId: 'session-1', generation },
          now: NOW,
        },
      ]);
      expect(credentials).toEqual({
        accessToken: `token-${generation}`,
        accessTokenExpiresAt: at(900_000),
        refreshToken: 'refresh-token',
        sessionExpiresAt: times.absoluteExpiresAt,
      });
    },
  );
});

describe('GoogleSignIn.abandon (AC-5)', () => {
  it('puts the client counter back as it was (AC-5)', async () => {
    const { counters, google } = setup();
    const pending = await google.begin(BEGIN);
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });

    await google.abandon(pending);

    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 0 });
  });

  it('never throws when the release fails (AC-5)', async () => {
    const { counters, google } = setup();
    const pending = await google.begin(BEGIN);
    counters.lockByIdFailures = 1;

    await expect(google.abandon(pending)).resolves.toBeUndefined();
    expect(counters.row(CLIENT_KEY)).toMatchObject({ failureCount: 1 });
  });
});
