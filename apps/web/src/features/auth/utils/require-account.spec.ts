// @vitest-environment node
import { redirect } from 'next/navigation';
import { getAccount } from '@/lib/api/get-account';
import { requireAccount } from './require-account';

vi.mock('@/lib/api/get-account', () => ({ getAccount: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

const account = vi.mocked(getAccount);

beforeEach(() => {
  account.mockReset();
  vi.mocked(redirect).mockClear();
});

describe('requireAccount', () => {
  it('returns the fullName of an ok result (AC-6)', async () => {
    account.mockResolvedValue({ ok: true, data: { fullName: 'Олена Петренко' } });

    expect(await requireAccount('uk')).toEqual({ fullName: 'Олена Петренко' });
    expect(redirect).not.toHaveBeenCalled();
  });

  it.each([
    ['uk', '/api/session/clear?locale=uk'],
    ['en', '/api/session/clear?locale=en'],
  ] as const)('redirects to the clear handler for session_invalid in %s (AC-6)', async (locale, url) => {
    account.mockResolvedValue({ ok: false, status: 401, error: { code: 'session_invalid' } });

    await expect(requireAccount(locale)).rejects.toThrow(`NEXT_REDIRECT:${url}`);
    expect(redirect).toHaveBeenCalledWith(url);
  });

  it.each([
    ['unexpected 500', { ok: false, status: 500, error: { code: 'unexpected' } }],
    ['another 401 code', { ok: false, status: 401, error: { code: 'invalid_credentials' } }],
    ['a 429', { ok: false, status: 429, error: { code: 'rate_limited' } }],
  ] as const)('returns null without redirecting for %s (AC-7)', async (_name, result) => {
    account.mockResolvedValue(result);

    expect(await requireAccount('en')).toBeNull();
    expect(redirect).not.toHaveBeenCalled();
  });

  it('maps by code, not by status: a 500 with code session_invalid redirects (AC-6)', async () => {
    account.mockResolvedValue({ ok: false, status: 500, error: { code: 'session_invalid' } });

    await expect(requireAccount('en')).rejects.toThrow('NEXT_REDIRECT');
  });
});
