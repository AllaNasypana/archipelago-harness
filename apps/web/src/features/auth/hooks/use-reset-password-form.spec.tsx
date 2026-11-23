import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useResetPasswordForm } from './use-reset-password-form';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const onLinkFailure = vi.fn();
const TOKEN = 'tok-SECRET_123';
const PASSWORD = 'Abcdef1!';

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
}

async function renderFilled(confirmation = PASSWORD) {
  const hook = renderHook(() => useResetPasswordForm({ token: TOKEN, onLinkFailure }), {
    wrapper,
  });
  await act(async () => {
    await hook.result.current
      .register('password')
      .onChange({ target: { name: 'password', value: PASSWORD }, type: 'change' });
    await hook.result.current.register('passwordConfirmation').onChange({
      target: { name: 'passwordConfirmation', value: confirmation },
      type: 'change',
    });
  });
  return hook;
}

const bff = (status: number, body?: unknown) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status });

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  replace.mockReset();
  onLinkFailure.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useResetPasswordForm success (AC-2)', () => {
  it('posts only token, password and passwordConfirmation to the BFF (AC-2, AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/auth/password-reset/confirm');
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(init.body as string)).toEqual({
      token: TOKEN,
      password: PASSWORD,
      passwordConfirmation: PASSWORD,
    });
  });

  it('opens Login with the notice once, stays loading and sends nothing more (AC-2)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });
    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledWith('/en/login?password-updated=1');
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);
    expect(showMock).not.toHaveBeenCalled();
  });

  it.each([
    ['a 500', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    [
      'a 400 with field errors',
      () =>
        fetchMock.mockResolvedValue(
          bff(400, { code: 'validation_failed', fieldErrors: { password: ['password_policy'] } }),
        ),
    ],
    [
      'an expired link',
      () => fetchMock.mockResolvedValue(bff(422, { code: 'password_reset_link_expired' })),
    ],
  ])('never opens Login after %s (AC-2)', async (_name, arrange) => {
    arrange();
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(replace).not.toHaveBeenCalled();
  });
});

describe('useResetPasswordForm client validation (AC-1)', () => {
  it('sends nothing for a mismatched confirmation and reports it as text (AC-1)', async () => {
    const { result } = await renderFilled('Abcdef1?');

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.fieldErrors.passwordConfirmation).toBe('Passwords do not match.');
    expect(result.current.fieldErrors.password).toBeUndefined();
  });

  it('reports the server field errors as text under both fields and shows no toast (AC-1)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, {
        code: 'validation_failed',
        fieldErrors: { password: ['password_policy'], passwordConfirmation: ['matches_password'] },
      }),
    );
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.fieldErrors).toEqual({
      password: 'The password does not meet every requirement in the list.',
      passwordConfirmation: 'Passwords do not match.',
    });
    expect(showMock).not.toHaveBeenCalled();
  });

  it('reports the checklist state of the typed password (AC-1)', async () => {
    const { result } = await renderFilled();

    expect(result.current.passwordChecks).toEqual({
      length: true,
      uppercase: true,
      lowercase: true,
      digit: true,
      special: true,
    });
  });
});

describe('useResetPasswordForm link failures (AC-3)', () => {
  it.each([
    ['password_reset_link_expired', 'link_expired'],
    ['password_reset_link_invalid', 'link_invalid'],
  ])('calls onLinkFailure with the kind for %s and shows no toast (AC-3)', async (code, kind) => {
    fetchMock.mockResolvedValue(bff(422, { code }));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(onLinkFailure).toHaveBeenCalledTimes(1);
    expect(onLinkFailure).toHaveBeenCalledWith(kind);
    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });
});

describe('useResetPasswordForm submit guard and errors (AC-4)', () => {
  it('sends one request for three synchronous submits in one tick and reports loading', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result } = await renderFilled();

    await act(async () => {
      void result.current.onSubmit();
      void result.current.onSubmit();
      void result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);
  });

  it.each([
    ['a 500 unexpected', () => fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }))],
    ['an unknown code', () => fetchMock.mockResolvedValue(bff(500, { code: 'something_else' }))],
    ['a non-JSON body', () => fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }))],
    ['a fetch rejection', () => fetchMock.mockRejectedValue(new TypeError('network'))],
  ])(
    'shows one destructive toast after %s, releases the lock and is not loading (AC-4)',
    async (_name, arrange) => {
      arrange();
      const { result } = await renderFilled();

      await act(async () => {
        await result.current.onSubmit();
      });

      expect(showMock).toHaveBeenCalledTimes(1);
      expect(showMock).toHaveBeenCalledWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      expect(result.current.isLoading).toBe(false);
      expect(replace).not.toHaveBeenCalled();
      expect(onLinkFailure).not.toHaveBeenCalled();

      fetchMock.mockResolvedValue(bff(204));
      await act(async () => {
        await result.current.onSubmit();
      });

      expect(fetchMock).toHaveBeenCalledTimes(2);
    },
  );

  it('dismisses the earlier toast before it shows the next one (AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    showMock.mockReturnValueOnce('first').mockReturnValueOnce('second');
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(showMock).toHaveBeenCalledTimes(2);
    expect(dismissMock).toHaveBeenCalledWith('first');
    expect(dismissMock.mock.invocationCallOrder[0]).toBeLessThan(
      showMock.mock.invocationCallOrder[1] as number,
    );
  });
});
