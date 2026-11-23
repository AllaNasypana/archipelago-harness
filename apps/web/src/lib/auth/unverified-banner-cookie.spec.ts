// @vitest-environment node
import { fakeCookies } from '@/test/fake-cookies';
import {
  clearBannerDismissed,
  isBannerDismissed,
  setBannerDismissed,
} from './unverified-banner-cookie';

const NAME = 'unverified_banner_dismissed';
const attributes = { httpOnly: true, secure: false, sameSite: 'lax', path: '/' };

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('setBannerDismissed', () => {
  it('writes value 1 as a browser-session cookie: no maxAge, no expires (AC-2)', () => {
    const { store, setCalls } = fakeCookies();

    setBannerDismissed(store);

    expect(setCalls).toEqual([[NAME, '1', attributes]]);
    const options = setCalls[0]?.[2] ?? {};
    expect(options).not.toHaveProperty('maxAge');
    expect(options).not.toHaveProperty('expires');
  });

  it('is Secure in production (AC-6)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { store, setCalls } = fakeCookies();

    setBannerDismissed(store);

    expect(setCalls).toEqual([[NAME, '1', { ...attributes, secure: true }]]);
  });
});

describe('clearBannerDismissed', () => {
  it('expires a present cookie repeating every attribute (AC-5)', () => {
    const { store, setCalls } = fakeCookies({ [NAME]: '1' });

    clearBannerDismissed(store);

    expect(setCalls).toEqual([[NAME, '', { ...attributes, maxAge: 0 }]]);
  });

  it('repeats Secure in production when it expires the cookie (AC-5)', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { store, setCalls } = fakeCookies({ [NAME]: '1' });

    clearBannerDismissed(store);

    expect(setCalls).toEqual([[NAME, '', { ...attributes, secure: true, maxAge: 0 }]]);
  });

  it('writes nothing when the request carries no such cookie (AC-5)', () => {
    const { store, setCalls } = fakeCookies({ other: '1' });

    clearBannerDismissed(store);

    expect(setCalls).toEqual([]);
  });
});

describe('isBannerDismissed', () => {
  it('is true only for the value 1 (AC-2)', () => {
    expect(isBannerDismissed(fakeCookies({ [NAME]: '1' }).store)).toBe(true);
  });

  it.each([
    ['absent', {}],
    ['empty', { [NAME]: '' }],
    ['0', { [NAME]: '0' }],
    ['true', { [NAME]: 'true' }],
    ['11', { [NAME]: '11' }],
  ])('is false when the cookie is %s (AC-1)', (_name, jar) => {
    expect(isBannerDismissed(fakeCookies(jar).store)).toBe(false);
  });
});
