// @vitest-environment node
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { redirectIfSessionEnded } from './redirect-if-session-ended';

vi.mock('next/headers', () => ({ headers: vi.fn() }));
vi.mock('next/navigation', () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  returnTo(null);
});

const returnTo = (value: string | null) =>
  vi
    .mocked(headers)
    .mockResolvedValue(new Headers(value === null ? {} : { 'x-return-to': value }) as never);

describe('redirectIfSessionEnded', () => {
  it.each([
    ['uk', 'session_invalid'],
    ['en', 'session_expired'],
    ['en', 'session_missing'],
  ] as const)(
    'redirects to the clear handler with the locale for %s %s (AC-6)',
    async (locale, code) => {
      const url = `/api/session/clear?locale=${locale}`;

      await expect(redirectIfSessionEnded(locale, code)).rejects.toThrow(`NEXT_REDIRECT:${url}`);
      expect(redirect).toHaveBeenCalledWith(url);
    },
  );

  it.each(['session_invalid', 'session_expired', 'session_missing'])(
    'adds the encoded return path from x-return-to for %s (AC-6)',
    async (code) => {
      returnTo('/uk/projects/p-1?x=1&y=2');
      const url = '/api/session/clear?locale=uk&returnTo=%2Fuk%2Fprojects%2Fp-1%3Fx%3D1%26y%3D2';

      await expect(redirectIfSessionEnded('uk', code)).rejects.toThrow(`NEXT_REDIRECT:${url}`);
      expect(redirect).toHaveBeenCalledWith(url);
    },
  );

  it.each(['unexpected', 'invalid_credentials', 'forbidden', 'project_not_found'])(
    'returns without redirecting for the code %s (AC-6)',
    async (code) => {
      await expect(redirectIfSessionEnded('en', code)).resolves.toBeUndefined();
      expect(redirect).not.toHaveBeenCalled();
    },
  );
});
