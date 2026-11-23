// @vitest-environment node
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAccount } from '@/lib/api/get-account';
import { readVerifyViewer } from './read-verify-viewer';

vi.mock('@/lib/api/get-account', () => ({ getAccount: vi.fn() }));
vi.mock('next/headers', () => ({ headers: vi.fn() }));
vi.mock('next/navigation', () => ({ redirect: vi.fn() }));

const account = vi.mocked(getAccount);
const signedOut = { isSignedIn: false, isEmailVerified: false };

beforeEach(() => {
  account.mockReset();
  vi.mocked(redirect).mockClear();
  vi.mocked(headers).mockClear();
});
afterEach(() => {
  expect(redirect).not.toHaveBeenCalled();
  expect(headers).not.toHaveBeenCalled();
});

describe('readVerifyViewer', () => {
  it.each([true, false])(
    'is signed in with emailVerified %s (AC-4, AC-5)',
    async (emailVerified) => {
      account.mockResolvedValue({
        ok: true,
        data: { fullName: 'Ada', email: 'ada@example.com', emailVerified },
      });

      expect(await readVerifyViewer()).toEqual({
        isSignedIn: true,
        isEmailVerified: emailVerified,
      });
    },
  );

  it.each([
    ['session_missing', 401],
    ['session_expired', 401],
    ['session_invalid', 401],
    ['unexpected', 500],
  ])('is signed out for %s without redirecting (AC-7)', async (code, status) => {
    account.mockResolvedValue({ ok: false, status, error: { code } });

    expect(await readVerifyViewer()).toEqual(signedOut);
  });

  it('is signed out when getAccount throws, and does not rethrow (AC-7)', async () => {
    account.mockRejectedValue(new Error('boom'));

    expect(await readVerifyViewer()).toEqual(signedOut);
  });
});
