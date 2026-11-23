// @vitest-environment node
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAccount } from '@/lib/api/get-account';
import { requireAccount } from './require-account';

vi.mock('@/lib/api/get-account', () => ({ getAccount: vi.fn() }));
vi.mock('next/headers', () => ({ headers: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

const account = vi.mocked(getAccount);

beforeEach(() => {
  account.mockReset();
  vi.mocked(redirect).mockClear();
  returnTo(null);
});

const returnTo = (value: string | null) =>
  vi
    .mocked(headers)
    .mockResolvedValue(new Headers(value === null ? {} : { 'x-return-to': value }) as never);

describe('requireAccount', () => {
  it.each([[true], [false]])(
    'returns the fullName, email and emailVerified %s of an ok result (AC-1, AC-3, AC-6)',
    async (emailVerified) => {
      account.mockResolvedValue({
        ok: true,
        data: { fullName: 'Олена Петренко', email: 'o@example.com', emailVerified },
      });

      expect(await requireAccount('uk')).toEqual({
        fullName: 'Олена Петренко',
        email: 'o@example.com',
        emailVerified,
      });
      expect(redirect).not.toHaveBeenCalled();
    },
  );

  it.each([
    ['uk', 'session_invalid'],
    ['en', 'session_expired'],
    ['en', 'session_missing'],
  ] as const)(
    'redirects to the clear handler with the locale for %s %s and no header (AC-4)',
    async (locale, code) => {
      account.mockResolvedValue({ ok: false, status: 401, error: { code } });
      const url = `/api/session/clear?locale=${locale}`;

      await expect(requireAccount(locale)).rejects.toThrow(`NEXT_REDIRECT:${url}`);
      expect(redirect).toHaveBeenCalledWith(url);
    },
  );

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'adds the encoded return path from x-return-to for %s (AC-4)',
    async (code) => {
      returnTo('/uk/goals?x=1&y=2');
      account.mockResolvedValue({ ok: false, status: 401, error: { code } });
      const url = '/api/session/clear?locale=uk&returnTo=%2Fuk%2Fgoals%3Fx%3D1%26y%3D2';

      await expect(requireAccount('uk')).rejects.toThrow(`NEXT_REDIRECT:${url}`);
      expect(redirect).toHaveBeenCalledWith(url);
    },
  );

  it.each([
    ['unexpected 500', { ok: false, status: 500, error: { code: 'unexpected' } }],
    ['another 401 code', { ok: false, status: 401, error: { code: 'invalid_credentials' } }],
    ['a 429', { ok: false, status: 429, error: { code: 'rate_limited' } }],
  ] as const)('returns null without redirecting for %s (AC-3)', async (_name, result) => {
    account.mockResolvedValue(result);

    expect(await requireAccount('en')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('maps by code, not by status: a 500 with code session_invalid redirects (AC-4)', async () => {
    account.mockResolvedValue({ ok: false, status: 500, error: { code: 'session_invalid' } });

    await expect(requireAccount('en')).rejects.toThrow('NEXT_REDIRECT');
  });
});
