import { requireAccount } from '../utils/require-account';
import { UnverifiedBanner } from './unverified-banner';
import { UnverifiedBannerGate } from './unverified-banner-gate';
import { fakeCookies } from '@/test/fake-cookies';

const state = vi.hoisted(() => ({
  jar: undefined as unknown as ReturnType<typeof import('@/test/fake-cookies').fakeCookies>,
}));

vi.mock('next/headers', () => ({ cookies: async () => state.jar.store }));
vi.mock('../utils/require-account', () => ({ requireAccount: vi.fn() }));
vi.mock('./unverified-banner', () => ({ UnverifiedBanner: () => null }));

const NAME = 'unverified_banner_dismissed';
const account = vi.mocked(requireAccount);
const unverified = { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified: false };

beforeEach(() => {
  state.jar = fakeCookies();
  account.mockReset().mockResolvedValue(unverified);
});

describe('UnverifiedBannerGate', () => {
  it.each([['en'], ['uk']] as const)(
    'renders the client banner with no props for an Unverified user without the cookie, %s (AC-1)',
    async (locale) => {
      const element = await UnverifiedBannerGate({ locale });

      expect(element?.type).toBe(UnverifiedBanner);
      expect(element?.props).toEqual({});
      expect(account).toHaveBeenCalledExactlyOnceWith(locale);
    },
  );

  it('renders nothing when the dismissal cookie is 1 (AC-2)', async () => {
    state.jar = fakeCookies({ [NAME]: '1' });

    expect(await UnverifiedBannerGate({ locale: 'en' })).toBeNull();
  });

  it.each([['0'], [''], ['true']])(
    'still renders the banner when the cookie value is %j (AC-1)',
    async (value) => {
      state.jar = fakeCookies({ [NAME]: value });

      const element = await UnverifiedBannerGate({ locale: 'en' });

      expect(element?.type).toBe(UnverifiedBanner);
    },
  );

  it.each([
    ['absent', {}],
    ['present', { [NAME]: '1' }],
  ])('renders nothing for a Verified user with the cookie %s (AC-3)', async (_name, jar) => {
    account.mockResolvedValue({ fullName: 'A', email: 'a@b.c', emailVerified: true });
    state.jar = fakeCookies(jar);

    expect(await UnverifiedBannerGate({ locale: 'en' })).toBeNull();
  });

  it.each([
    ['absent', {}],
    ['present', { [NAME]: '1' }],
  ])(
    'renders nothing when the account read failed and the cookie is %s (AC-3)',
    async (_name, jar) => {
      account.mockResolvedValue(null);
      state.jar = fakeCookies(jar);

      expect(await UnverifiedBannerGate({ locale: 'en' })).toBeNull();
    },
  );

  it('lets a redirect from requireAccount propagate (AC-3)', async () => {
    account.mockRejectedValue(new Error('NEXT_REDIRECT'));

    await expect(UnverifiedBannerGate({ locale: 'en' })).rejects.toThrow('NEXT_REDIRECT');
  });
});
