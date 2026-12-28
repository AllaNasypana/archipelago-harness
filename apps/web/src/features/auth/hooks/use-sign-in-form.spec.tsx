import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { isUnloadPrevented } from '@/test/is-unload-prevented';
import { useSignInForm } from './use-sign-in-form';

const replace = vi.fn();
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
}

async function renderFilled() {
  const hook = renderHook(() => useSignInForm(), { wrapper });
  await act(async () => {
    await hook.result.current.register('email').onChange({
      target: { name: 'email', value: 'a@b.c' },
      type: 'change',
    });
    await hook.result.current.register('password').onChange({
      target: { name: 'password', value: 'secret' },
      type: 'change',
    });
  });
  return hook;
}

const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', { ...window.location, replace });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useSignInForm submit guard (D7)', () => {
  it('sends one request for two synchronous submits in one tick (AC-2)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result } = await renderFilled();

    await act(async () => {
      void result.current.onSubmit();
      void result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('sends nothing after a successful sign-in and stays loading (AC-2)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);
  });

  it('sends nothing while a rate-limit wait is running (AC-4)', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ code: 'rate_limited' }), {
        status: 429,
        headers: { 'Retry-After': '5' },
      }),
    );
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });
    await waitFor(() => expect(result.current.isWaiting).toBe(true));
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

const bff = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers });

const unauthorized = () => bff(401, { code: 'invalid_credentials' });

/** A real input registered as the password field, so `setFocus` has an element to focus. */
function attachField(hook: Awaited<ReturnType<typeof renderFilled>>, name: 'email' | 'password') {
  const input = document.createElement('input');
  document.body.append(input);
  hook.result.current.register(name).ref(input);
  return input;
}

describe('useSignInForm error toast (AC-4, AC-5, AC-6)', () => {
  it('shows a destructive toast after a 401 (AC-4)', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    showMock.mockReturnValue('t1');
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(showMock).toHaveBeenCalledTimes(1);
    expect(showMock).toHaveBeenCalledWith({
      tone: 'destructive',
      title: 'Invalid email or password.',
    });
  });

  it('shows a warning toast without a description for a 429 with Retry-After (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(showMock).toHaveBeenCalledWith({ tone: 'warning', title: 'Too many sign-in attempts.' });
  });

  it('focuses the password before the toast is shown (AC-5)', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    const hook = await renderFilled();
    const password = attachField(hook, 'password');
    const focusedWhenShown: boolean[] = [];
    showMock.mockImplementation(() => {
      focusedWhenShown.push(document.activeElement === password);
      return 't1';
    });

    await act(async () => {
      await hook.result.current.onSubmit();
    });

    expect(focusedWhenShown).toEqual([true]);
    password.remove();
  });

  it('shows no toast for a validation failure and focuses the first invalid field (AC-4, AC-5)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const hook = await renderFilled();
    const email = attachField(hook, 'email');

    await act(async () => {
      await hook.result.current.onSubmit();
    });

    expect(showMock).not.toHaveBeenCalled();
    expect(hook.result.current.fieldErrors.email).toBe('This value is too long.');
    expect(email).toHaveFocus();
    email.remove();
  });

  it('shows no toast and sends no request for a client validation failure (AC-4, AC-7)', async () => {
    const hook = renderHook(() => useSignInForm(), { wrapper });

    await act(async () => {
      await hook.result.current.onSubmit();
    });

    expect(showMock).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.fieldErrors.email).toBeTruthy();
  });

  it('dismisses the previous toast at submit and again before showing the next (AC-4, AC-5)', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(unauthorized()));
    showMock.mockReturnValueOnce('t1').mockReturnValueOnce('t2');
    const { result } = await renderFilled();
    await act(async () => {
      await result.current.onSubmit();
    });
    expect(dismissMock).not.toHaveBeenCalledWith('t2');
    dismissMock.mockClear();

    await act(async () => {
      // The 401 cleared the password, so the second attempt types it again.
      await result.current.register('password').onChange({
        target: { name: 'password', value: 'secret' },
        type: 'change',
      });
      await result.current.onSubmit();
    });

    expect(dismissMock).toHaveBeenCalledWith('t1');
    expect(showMock).toHaveBeenCalledTimes(2);
    const lastDismiss = Math.max(...dismissMock.mock.invocationCallOrder);
    expect(lastDismiss).toBeLessThan(showMock.mock.invocationCallOrder[1]);
    expect(dismissMock).not.toHaveBeenCalledWith('t2');
  });

  it('leaves the toast alone for a submit blocked by the countdown (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }));
    showMock.mockReturnValue('t1');
    const { result } = await renderFilled();
    await act(async () => {
      await result.current.onSubmit();
    });
    await waitFor(() => expect(result.current.isWaiting).toBe(true));
    dismissMock.mockClear();
    showMock.mockClear();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(dismissMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });

  it('dismisses the toast on unmount (AC-4)', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    showMock.mockReturnValue('t1');
    const hook = await renderFilled();
    await act(async () => {
      await hook.result.current.onSubmit();
    });
    dismissMock.mockClear();

    hook.unmount();

    expect(dismissMock).toHaveBeenCalledWith('t1');
  });

  it('exposes the constant button name only while waiting (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }));
    const { result } = await renderFilled();
    expect(result.current.submitName).toBeUndefined();

    await act(async () => {
      await result.current.onSubmit();
    });

    await waitFor(() => expect(result.current.isWaiting).toBe(true));
    expect(result.current.submitName).toBe('Sign In');
    expect(result.current.submitLabel).toBe('Sign In (5s)');
  });
});

describe('useSignInForm clears errors on edit (AC-7)', () => {
  const change = (
    hook: Awaited<ReturnType<typeof renderFilled>>,
    name: 'email' | 'password',
    value: string,
  ) =>
    act(async () => {
      await hook.result.current
        .register(name)
        .onChange({ target: { name, value }, type: 'change' });
    });

  it('clears a client error of the edited field at once and does not revalidate (AC-7)', async () => {
    const hook = await renderFilled();
    await change(hook, 'email', '   ');
    await act(async () => {
      await hook.result.current.onSubmit();
    });
    expect(hook.result.current.fieldErrors.email).toBe('This field is required.');

    await change(hook, 'email', 'x');
    expect(hook.result.current.fieldErrors.email).toBeFalsy();
    await change(hook, 'email', '');

    expect(hook.result.current.fieldErrors.email).toBeFalsy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves the error of the other field (AC-7)', async () => {
    const hook = renderHook(() => useSignInForm(), { wrapper });
    await act(async () => {
      await hook.result.current.onSubmit();
    });
    expect(hook.result.current.fieldErrors.email).toBeTruthy();
    expect(hook.result.current.fieldErrors.password).toBeTruthy();

    await change(hook as never, 'email', '');

    expect(hook.result.current.fieldErrors.email).toBeFalsy();
    expect(hook.result.current.fieldErrors.password).toBeTruthy();
  });

  it('clears a server fieldErrors error of the edited field (AC-7)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const hook = await renderFilled();
    await act(async () => {
      await hook.result.current.onSubmit();
    });
    expect(hook.result.current.fieldErrors.email).toBe('This value is too long.');

    await change(hook, 'email', '');

    expect(hook.result.current.fieldErrors.email).toBeFalsy();
  });

  it('does not dismiss a visible toast when a field is edited (AC-7)', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    showMock.mockReturnValue('t1');
    const hook = await renderFilled();
    await act(async () => {
      await hook.result.current.onSubmit();
    });
    dismissMock.mockClear();

    await change(hook, 'password', 'x');

    expect(dismissMock).not.toHaveBeenCalled();
  });
});

describe('useSignInForm recovery mode (AC-3, AC-5)', () => {
  type Options = NonNullable<Parameters<typeof useSignInForm>[0]>;

  async function renderRecovery(options?: Options) {
    const hook = renderHook(() => useSignInForm(options), { wrapper });
    await act(async () => {
      await hook.result.current.register('email').onChange({
        target: { name: 'email', value: 'a@b.c' },
        type: 'change',
      });
      await hook.result.current.register('password').onChange({
        target: { name: 'password', value: 'secret' },
        type: 'change',
      });
    });
    return hook;
  }

  it.each([
    [
      'a valid returnTo under another locale',
      { recovery: { returnTo: '/uk/goals?x=1' } },
      '/en/goals?x=1',
    ],
    ['an absent returnTo', { recovery: { returnTo: undefined } }, '/en/dashboard'],
    ['a rejected returnTo', { recovery: { returnTo: '//evil.example' } }, '/en/dashboard'],
    ['no recovery option (Login)', undefined, '/en/dashboard'],
  ] as const)(
    'opens the right path as a new document after 204 with %s (US-08-13-web AC-1)',
    async (_name, options, expected) => {
      fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
      const { result } = await renderRecovery(options);

      await act(async () => {
        await result.current.onSubmit();
      });

      expect(replace).toHaveBeenCalledTimes(1);
      expect(replace).toHaveBeenCalledWith(expected);
    },
  );

  it('does not navigate after a failed sign-in (AC-3)', async () => {
    fetchMock.mockResolvedValue(unauthorized());
    const { result } = await renderRecovery({ recovery: { returnTo: '/en/goals' } });

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(replace).not.toHaveBeenCalled();
  });

  it('sends one request for two synchronous submits in one tick (AC-5)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result } = await renderRecovery({ recovery: { returnTo: undefined } });

    await act(async () => {
      void result.current.onSubmit();
      void result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('useSignInForm and the leave guard (US-08-13-web AC-1)', () => {
  it('disarms the guard before the new document is opened (AC-1)', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    const { result } = renderHook(() => ({ form: useSignInForm(), guard: useLeaveGuard() }), {
      wrapper,
    });
    await act(async () => {
      for (const [name, value] of [
        ['email', 'a@b.c'],
        ['password', 'secret'],
      ] as const) {
        await result.current.form.register(name).onChange({
          target: { name, value },
          type: 'change',
        });
      }
    });
    act(() => result.current.guard.arm(() => {}));
    expect(isUnloadPrevented()).toBe(true);
    let wasPrevented: boolean | null = null;
    replace.mockImplementationOnce(() => {
      wasPrevented = isUnloadPrevented();
    });

    await act(async () => {
      await result.current.form.onSubmit();
    });

    expect(replace).toHaveBeenCalledTimes(1);
    expect(wasPrevented).toBe(false);
  });
});
