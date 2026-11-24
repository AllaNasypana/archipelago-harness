import {
  SignJWT,
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  type JWK,
  type JWTPayload,
} from 'jose';
import { vi } from 'vitest';
import { FakeClock } from '../../../../test/support/fake-clock.js';
import { GoogleSignInFailedError } from '../domain/errors.js';
import { GoogleOidcIdentityProvider } from './google-oidc-identity-provider.js';

const NOW = new Date('2026-03-10T12:00:00.000Z');
const NOW_SECONDS = Math.floor(NOW.getTime() / 1000);
const CLIENT_ID = 'test-client-id.apps.googleusercontent.com';
const CLIENT_SECRET = 'GOCSPX-test-only-client-secret';
// Not normalized by `URL` on purpose: uppercase host, trailing slash, empty query (AC-3).
const REDIRECT_URI = 'https://App.Example.com/api/auth/google/callback/?';
const CODE = '4/0AY0e-g7-SECRET-authorization-code';
const VERIFIER = 'v'.repeat(43);
const GOOGLE_ACCESS_TOKEN = 'ya29.google-access-token-value';
const GOOGLE_REFRESH_TOKEN = '1//google-refresh-token-value';
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com'];

const signing = await generateKeyPair('RS256', { extractable: true });
const otherSigning = await generateKeyPair('RS256', { extractable: true });
const publicJwk: JWK = {
  ...(await exportJWK(signing.publicKey)),
  kid: 'k1',
  alg: 'RS256',
  use: 'sig',
};
const getKey = createLocalJWKSet({ keys: [publicJwk] });

const b64url = (value: object): string =>
  Buffer.from(JSON.stringify(value)).toString('base64url');

interface TokenOptions {
  key?: CryptoKey;
  issuer?: string;
  audience?: string | string[];
  exp?: number;
  azp?: string;
  claims?: JWTPayload;
}

/** An RS256 ID token signed by `key` (default: the trusted key) with the claims of a normal login. */
function idToken(options: TokenOptions = {}): Promise<string> {
  return new SignJWT({
    nonce: 'nonce-1',
    email: 'ada@example.com',
    email_verified: true,
    name: 'Ada Lovelace',
    given_name: 'Ada',
    family_name: 'Lovelace',
    ...(options.azp === undefined ? {} : { azp: options.azp }),
    ...options.claims,
  })
    .setProtectedHeader({ alg: 'RS256', kid: 'k1' })
    .setSubject('google-sub-1')
    .setIssuer(options.issuer ?? ISSUERS[0]!)
    .setAudience(options.audience ?? CLIENT_ID)
    .setIssuedAt(NOW_SECONDS - 60)
    .setExpirationTime(options.exp ?? NOW_SECONDS + 3600)
    .sign(options.key ?? signing.privateKey);
}

const tokenResponse = (token: unknown, status = 200) =>
  new Response(
    JSON.stringify({
      id_token: token,
      access_token: GOOGLE_ACCESS_TOKEN,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      expires_in: 3599,
      token_type: 'Bearer',
    }),
    { status, headers: { 'content-type': 'application/json' } },
  );

function setup(respond: () => Promise<Response> | Response) {
  const fetchFn = vi.fn<typeof fetch>(() => Promise.resolve(respond()));
  const provider = new GoogleOidcIdentityProvider(
    {
      clientId: CLIENT_ID,
      clientSecret: CLIENT_SECRET,
      redirectUri: REDIRECT_URI,
    },
    new FakeClock(NOW),
    fetchFn,
    getKey,
  );
  return { fetchFn, provider };
}

const authenticateWith = async (token: string) => {
  const { provider } = setup(() => tokenResponse(token));
  return provider.authenticate({ code: CODE, codeVerifier: VERIFIER });
};

async function refusal(attempt: Promise<unknown>): Promise<Error> {
  const error = await attempt.then(
    () => undefined,
    (caught: unknown) => caught,
  );
  expect(error).toBeInstanceOf(GoogleSignInFailedError);
  return error as Error;
}

describe('GoogleOidcIdentityProvider.authenticate — accepted tokens (AC-3)', () => {
  it.each(ISSUERS)(
    'accepts a token issued by %s and returns its claims',
    async (issuer) => {
      const claims = await authenticateWith(await idToken({ issuer }));

      expect(claims).toMatchObject({
        sub: 'google-sub-1',
        nonce: 'nonce-1',
        email: 'ada@example.com',
        email_verified: true,
        name: 'Ada Lovelace',
        given_name: 'Ada',
        family_name: 'Lovelace',
      });
    },
  );

  it('accepts an aud array that contains the client ID when there is no azp', async () => {
    const claims = await authenticateWith(
      await idToken({ audience: ['other-audience', CLIENT_ID] }),
    );

    expect(claims).toMatchObject({ sub: 'google-sub-1' });
  });

  it('accepts azp equal to the client ID', async () => {
    const claims = await authenticateWith(await idToken({ azp: CLIENT_ID }));

    expect(claims).toMatchObject({ sub: 'google-sub-1' });
  });

  it('accepts a token that expires one second after the clock', async () => {
    const claims = await authenticateWith(
      await idToken({ exp: NOW_SECONDS + 1 }),
    );

    expect(claims).toMatchObject({ sub: 'google-sub-1' });
  });
});

describe('GoogleOidcIdentityProvider.authenticate — rejected ID tokens (AC-3)', () => {
  const unsignedToken = `${b64url({ alg: 'none', typ: 'JWT' })}.${b64url({
    iss: ISSUERS[0],
    aud: CLIENT_ID,
    sub: 'google-sub-1',
    exp: NOW_SECONDS + 3600,
  })}.`;

  const cases: [string, () => Promise<string>][] = [
    [
      'a signature by another key',
      () => idToken({ key: otherSigning.privateKey }),
    ],
    ['the wrong issuer', () => idToken({ issuer: 'https://evil.example.com' })],
    [
      'an issuer that only contains a Google issuer',
      () => idToken({ issuer: 'https://accounts.google.com.evil.example' }),
    ],
    ['the wrong audience', () => idToken({ audience: 'another-client-id' })],
    [
      'an aud array without the client ID',
      () => idToken({ audience: ['a', 'b'] }),
    ],
    [
      'exp equal to the clock (no tolerance)',
      () => idToken({ exp: NOW_SECONDS }),
    ],
    [
      'exp one second before the clock',
      () => idToken({ exp: NOW_SECONDS - 1 }),
    ],
    [
      'an azp that is not the client ID',
      () => idToken({ azp: 'another-client-id' }),
    ],
    [
      'an HS256 signature',
      () =>
        new SignJWT({ nonce: 'nonce-1' })
          .setProtectedHeader({ alg: 'HS256', kid: 'k1' })
          .setSubject('google-sub-1')
          .setIssuer(ISSUERS[0]!)
          .setAudience(CLIENT_ID)
          .setExpirationTime(NOW_SECONDS + 3600)
          .sign(new TextEncoder().encode('s'.repeat(32))),
    ],
    ['alg none', () => Promise.resolve(unsignedToken)],
    ['a malformed JWT', () => Promise.resolve('not.a.jwt')],
    ['a string that is not a JWT', () => Promise.resolve('garbage')],
  ];

  it.each(cases)('answers id_token_invalid for %s', async (_name, build) => {
    const error = await refusal(authenticateWith(await build()));

    expect(error).toMatchObject({ reason: 'id_token_invalid' });
  });

  it('answers id_token_invalid when the Google keys cannot be fetched', async () => {
    const fetchFn = vi.fn<typeof fetch>(() =>
      Promise.resolve(tokenResponse('placeholder')),
    );
    const provider = new GoogleOidcIdentityProvider(
      {
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        redirectUri: REDIRECT_URI,
      },
      new FakeClock(NOW),
      fetchFn,
      () => Promise.reject(new Error('jwks unreachable')),
    );
    fetchFn.mockResolvedValueOnce(tokenResponse(await idToken()));

    const error = await refusal(
      provider.authenticate({ code: CODE, codeVerifier: VERIFIER }),
    );

    expect(error).toMatchObject({ reason: 'id_token_invalid' });
  });
});

describe('GoogleOidcIdentityProvider.authenticate — code exchange (AC-3)', () => {
  it('posts the six form fields to the Google token endpoint, with the redirect URI exactly as configured', async () => {
    const { fetchFn, provider } = setup(() => tokenResponse('placeholder'));
    fetchFn.mockResolvedValueOnce(tokenResponse(await idToken()));

    await provider.authenticate({ code: CODE, codeVerifier: VERIFIER });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url instanceof URL ? url.href : url).toBe(
      'https://oauth2.googleapis.com/token',
    );
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toContain(
      'application/x-www-form-urlencoded',
    );
    const form = new URLSearchParams(init?.body as string | URLSearchParams);
    expect(Object.fromEntries(form)).toEqual({
      grant_type: 'authorization_code',
      code: CODE,
      code_verifier: VERIFIER,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      redirect_uri: REDIRECT_URI,
    });
    expect([...form.keys()]).toHaveLength(6);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ['a non-2xx answer', () => new Response('invalid_grant', { status: 400 })],
    ['a 500 answer', () => new Response('boom', { status: 500 })],
    [
      'a response without id_token',
      () =>
        new Response(JSON.stringify({ access_token: 'x' }), { status: 200 }),
    ],
    ['a non-string id_token', () => tokenResponse(12345)],
    ['a null id_token', () => tokenResponse(null)],
    ['a body that is not JSON', () => new Response('<html>', { status: 200 })],
  ])('answers exchange_failed for %s', async (_name, respond) => {
    const { provider } = setup(respond);

    const error = await refusal(
      provider.authenticate({ code: CODE, codeVerifier: VERIFIER }),
    );

    expect(error).toMatchObject({ reason: 'exchange_failed' });
  });

  it.each([
    ['fetch rejects', () => new Error(`connect ECONNREFUSED ${CODE}`)],
    [
      'the request times out',
      () => new DOMException('The operation timed out', 'TimeoutError'),
    ],
    [
      'the request is aborted',
      () => new DOMException('This operation was aborted', 'AbortError'),
    ],
  ])('answers exchange_failed when %s', async (_name, failure) => {
    const fetchFn = vi.fn<typeof fetch>(() => Promise.reject(failure()));
    const provider = new GoogleOidcIdentityProvider(
      {
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        redirectUri: REDIRECT_URI,
      },
      new FakeClock(NOW),
      fetchFn,
      getKey,
    );

    const error = await refusal(
      provider.authenticate({ code: CODE, codeVerifier: VERIFIER }),
    );

    expect(error).toMatchObject({ reason: 'exchange_failed' });
  });
});

describe('GoogleOidcIdentityProvider.authenticate — nothing leaks (AC-6, GOOG-AC-10)', () => {
  it("returns only the named claims and none of Google's tokens", async () => {
    const token = await idToken({
      claims: { hd: 'example.com', picture: 'https://p' },
    });

    const claims = await authenticateWith(token);

    expect(claims).toMatchObject({
      sub: 'google-sub-1',
      email: 'ada@example.com',
    });
    expect(Object.keys(claims).sort()).toEqual(
      expect.arrayContaining(['sub', 'nonce', 'email', 'email_verified']),
    );
    for (const key of Object.keys(claims)) {
      expect([
        'sub',
        'nonce',
        'email',
        'email_verified',
        'name',
        'given_name',
        'family_name',
      ]).toContain(key);
    }
    const json = JSON.stringify(claims);
    for (const secret of [GOOGLE_ACCESS_TOKEN, GOOGLE_REFRESH_TOKEN, token]) {
      expect(json).not.toContain(secret);
    }
  });

  it.each([
    [
      'a non-2xx answer',
      () => new Response(`invalid_grant ${CODE} ${VERIFIER}`, { status: 400 }),
    ],
    ['a missing id_token', () => tokenResponse(undefined)],
  ])(
    'keeps the code, verifier and Google text out of the error for %s',
    async (_name, respond) => {
      const { provider } = setup(respond);

      const error = await refusal(
        provider.authenticate({ code: CODE, codeVerifier: VERIFIER }),
      );

      expect(error).toMatchObject({ reason: 'exchange_failed' });
      for (const secret of [CODE, VERIFIER, 'invalid_grant', CLIENT_SECRET]) {
        expect(error.message).not.toContain(secret);
        expect(String(error.stack)).not.toContain(secret);
      }
    },
  );

  it('keeps the fetch error text out of the error', async () => {
    const fetchFn = vi.fn<typeof fetch>(() =>
      Promise.reject(new Error(`connect ECONNREFUSED ${CODE} ${VERIFIER}`)),
    );
    const provider = new GoogleOidcIdentityProvider(
      {
        clientId: CLIENT_ID,
        clientSecret: CLIENT_SECRET,
        redirectUri: REDIRECT_URI,
      },
      new FakeClock(NOW),
      fetchFn,
      getKey,
    );

    const error = await refusal(
      provider.authenticate({ code: CODE, codeVerifier: VERIFIER }),
    );

    expect(error).toMatchObject({ reason: 'exchange_failed' });
    expect(error.message).not.toContain('ECONNREFUSED');
    expect(error.message).not.toContain(CODE);
    expect(error.message).not.toContain(VERIFIER);
  });

  it('keeps the jose error text out of the error', async () => {
    const error = await refusal(
      authenticateWith(await idToken({ key: otherSigning.privateKey })),
    );

    expect(error).toMatchObject({ reason: 'id_token_invalid' });
    expect(error.message).not.toMatch(/signature|verification|JWS|JWT|claim/i);
    expect(error.message).not.toContain(CODE);
  });
});
