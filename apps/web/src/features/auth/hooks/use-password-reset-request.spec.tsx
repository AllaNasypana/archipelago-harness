import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { postPasswordReset } from '../requests/post-password-reset';
import { usePasswordResetRequest } from './use-password-reset-request';

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const lastCall = () => fetchMock.mock.calls.at(-1) as [string, RequestInit];

describe('postPasswordReset (AC-1, AC-5, AC-6)', () => {
  it.each(['en', 'uk'])(
    'posts { email, locale } as JSON to the BFF route in %s',
    async (locale) => {
      fetchMock.mockResolvedValue(bff(204));

      const outcome = await postPasswordReset({ email: 'a@b.c', locale });

      expect(outcome).toEqual({ ok: true });
      const [url, init] = lastCall();
      expect(url).toBe('/api/auth/password-reset');
      expect(init.method).toBe('POST');
      expect(JSON.parse(init.body as string)).toEqual({ email: 'a@b.c', locale });
      expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    },
  );

  it('maps 429 with Retry-After to rate_limited with the seconds', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));

    expect(await postPasswordReset({ email: 'a@b.c', locale: 'en' })).toEqual({
      ok: false,
      kind: 'rate_limited',
      seconds: 30,
    });
  });

  it('maps 429 without Retry-After to unknown seconds', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }));

    expect(await postPasswordReset({ email: 'a@b.c', locale: 'en' })).toEqual({
      ok: false,
      kind: 'rate_limited',
      seconds: null,
    });
  });

  it('maps a 400 with email fieldErrors', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );

    expect(await postPasswordReset({ email: 'a@b.c', locale: 'en' })).toEqual({
      ok: false,
      kind: 'validation_failed',
      fieldErrors: { email: ['max_length'] },
    });
  });

  it.each([
    ['a 500 unexpected', () => bff(500, { code: 'unexpected' })],
    ['a malformed JSON body', () => new Response('<html>', { status: 500 })],
    ['an empty body', () => bff(500)],
  ])('maps %s to unexpected', async (_name, make) => {
    fetchMock.mockImplementation(async () => make());

    expect(await postPasswordReset({ email: 'a@b.c', locale: 'en' })).toEqual({
      ok: false,
      kind: 'unexpected',
    });
  });

  it('maps a thrown fetch to unexpected and never rejects', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));

    await expect(postPasswordReset({ email: 'a@b.c', locale: 'en' })).resolves.toEqual({
      ok: false,
      kind: 'unexpected',
    });
  });
});

describe('usePasswordResetRequest (AC-1, AC-5)', () => {
  function wrapperFor(locale: Locale) {
    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <I18nProvider locale={locale} messages={getMessages(locale)}>
          <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
        </I18nProvider>
      );
    };
  }

  it.each(['en', 'uk'] as const)('adds the %s locale from the i18n context', async (locale) => {
    fetchMock.mockResolvedValue(bff(204));
    const { result } = renderHook(() => usePasswordResetRequest(), { wrapper: wrapperFor(locale) });

    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.mutateAsync('a@b.c');
    });

    expect(outcome).toEqual({ ok: true });
    expect(JSON.parse(lastCall()[1].body as string)).toEqual({ email: 'a@b.c', locale });
  });
});
