import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useForgotPasswordForm } from './use-forgot-password-form';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const onSent = vi.fn<(email: string) => void>();

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
}

const renderForm = (initialEmail = 'a@b.c') =>
  renderHook(() => useForgotPasswordForm({ initialEmail, onSent }), { wrapper });
type Hook = ReturnType<typeof renderForm>;

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const submit = (hook: Hook) =>
  act(async () => {
    await hook.result.current.onSubmit();
  });
const lastBody = () =>
  JSON.parse((fetchMock.mock.calls.at(-1)?.[1] as RequestInit).body as string) as unknown;

function attachField(hook: Hook) {
  const input = document.createElement('input');
  document.body.append(input);
  hook.result.current.register('email').ref(input);
  return input;
}

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  onSent.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useForgotPasswordForm success (AC-1)', () => {
  it('calls onSent with the trimmed email and sends { email, locale } (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const hook = renderForm('');
    await act(async () => {
      await hook.result.current.register('email').onChange({
        target: { name: 'email', value: '  a@b.c ' },
        type: 'change',
      });
    });

    await submit(hook);

    expect(lastBody()).toEqual({ email: 'a@b.c', locale: 'en' });
    expect(onSent).toHaveBeenCalledTimes(1);
    expect(onSent).toHaveBeenCalledWith('a@b.c');
  });

  it('stays loading after 204 and sends nothing more (AC-1, AC-4)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const hook = renderForm();

    await submit(hook);
    expect(hook.result.current.isLoading).toBe(true);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isLoading).toBe(true);
  });
});

describe('useForgotPasswordForm validation (AC-2)', () => {
  it.each([
    ['empty', '', 'Enter a valid email address.'],
    ['malformed', 'nope', 'Enter a valid email address.'],
    ['non-ASCII', "ім'я@приклад.укр", 'Enter a valid email address.'],
  ])('sends nothing for a %s email and shows the code text (AC-2)', async (_name, email, text) => {
    const hook = renderForm(email);

    await submit(hook);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
    expect(hook.result.current.fieldError).toBe(text);
  });

  it('shows max_length for 255 units (AC-2)', async () => {
    const hook = renderForm(`${'a'.repeat(255 - 1 - 'example.com'.length)}@example.com`);

    await submit(hook);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(hook.result.current.fieldError).toBe('This value is too long.');
  });

  it('clears the error on edit and does not revalidate until the next submit (AC-2)', async () => {
    const hook = renderForm('nope');
    await submit(hook);
    expect(hook.result.current.fieldError).toBeTruthy();

    await act(async () => {
      await hook.result.current.register('email').onChange({
        target: { name: 'email', value: 'x' },
        type: 'change',
      });
    });

    expect(hook.result.current.fieldError).toBeFalsy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows a server validation_failed code under the field, focuses it, no toast (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['max_length'] } }),
    );
    const hook = renderForm();
    const input = attachField(hook);

    await submit(hook);

    expect(hook.result.current.fieldError).toBe('This value is too long.');
    expect(input).toHaveFocus();
    expect(showMock).not.toHaveBeenCalled();
    input.remove();
  });

  it('reads an unknown server code as the unexpected text (AC-2)', async () => {
    fetchMock.mockResolvedValue(
      bff(400, { code: 'validation_failed', fieldErrors: { email: ['brand_new_code'] } }),
    );
    const hook = renderForm();

    await submit(hook);

    expect(hook.result.current.fieldError).toBe('Something went wrong. Please try again.');
  });
});

describe('useForgotPasswordForm failures (AC-3)', () => {
  it.each([
    ['a 500 unexpected', () => Promise.resolve(bff(500, { code: 'unexpected' }))],
    ['a network failure', () => Promise.reject(new TypeError('network'))],
    ['an unreadable body', () => Promise.resolve(new Response('<html>', { status: 502 }))],
  ])(
    'shows a destructive toast for %s, keeps the email and allows a new submit (AC-3)',
    async (_name, reply) => {
      fetchMock.mockImplementation(reply);
      const hook = renderForm();

      await submit(hook);

      expect(showMock).toHaveBeenCalledTimes(1);
      expect(showMock).toHaveBeenCalledWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      expect(hook.result.current.fieldError).toBeFalsy();
      expect(hook.result.current.isLoading).toBe(false);
      expect(onSent).not.toHaveBeenCalled();

      await submit(hook);

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(lastBody()).toEqual({ email: 'a@b.c', locale: 'en' });
    },
  );

  it('shows a warning toast without a number and starts the countdown for 429 + Retry-After (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '30' }));
    const hook = renderForm();

    await submit(hook);

    expect(showMock).toHaveBeenCalledWith({ tone: 'warning', title: 'Too many reset requests.' });
    await waitFor(() => expect(hook.result.current.isWaiting).toBe(true));
    expect(hook.result.current.submitLabel).toBe('Send Reset Link (30s)');
    expect(hook.result.current.submitName).toBe('Send Reset Link');
  });

  it('exposes no constant name when not waiting (AC-3)', () => {
    const hook = renderForm();

    expect(hook.result.current.submitName).toBeUndefined();
    expect(hook.result.current.submitLabel).toBe('Send Reset Link');
  });

  it.each([
    ['missing', undefined],
    ['invalid', 'soon'],
  ])(
    'shows the wait-a-moment description and no countdown for a %s Retry-After (AC-3)',
    async (_name, header) => {
      fetchMock.mockResolvedValue(
        bff(429, { code: 'rate_limited' }, header === undefined ? {} : { 'Retry-After': header }),
      );
      const hook = renderForm();

      await submit(hook);

      expect(showMock).toHaveBeenCalledWith({
        tone: 'warning',
        title: 'Too many reset requests.',
        description: 'Please wait a moment before trying again.',
      });
      expect(hook.result.current.isWaiting).toBe(false);
    },
  );

  it('sends nothing during the countdown and sends again when it ends (AC-3)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    fetchMock.mockResolvedValueOnce(bff(429, { code: 'rate_limited' }, { 'Retry-After': '2' }));
    const hook = renderForm();
    await submit(hook);
    expect(hook.result.current.isWaiting).toBe(true);

    await submit(hook);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValue(bff(204));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
    expect(hook.result.current.isWaiting).toBe(false);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(onSent).toHaveBeenCalledWith('a@b.c');
  });

  it('focuses the field before the toast is shown (AC-3)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'unexpected' }));
    const hook = renderForm();
    const input = attachField(hook);
    const focusedWhenShown: boolean[] = [];
    showMock.mockImplementation(() => {
      focusedWhenShown.push(document.activeElement === input);
      return 't1';
    });

    await submit(hook);

    expect(focusedWhenShown).toEqual([true]);
    input.remove();
  });

  it('dismisses the previous toast at the next submit (AC-3)', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(bff(500, { code: 'unexpected' })));
    showMock.mockReturnValueOnce('t1').mockReturnValueOnce('t2');
    const hook = renderForm();
    await submit(hook);
    dismissMock.mockClear();

    await submit(hook);

    expect(dismissMock).toHaveBeenCalledWith('t1');
    expect(showMock).toHaveBeenCalledTimes(2);
  });
});

describe('useForgotPasswordForm submit guard (AC-4)', () => {
  it('sends one request for two synchronous submits in one tick (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = renderForm();

    await act(async () => {
      void hook.result.current.onSubmit();
      void hook.result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('releases the lock after a failure (AC-4)', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(bff(500, { code: 'unexpected' })));
    const hook = renderForm();

    await submit(hook);
    await submit(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useForgotPasswordForm focus on mount (AC-1)', () => {
  it('focuses the field on mount when an email is kept (AC-1)', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const hook = renderHook(
      () => {
        const form = useForgotPasswordForm({ initialEmail: 'a@b.c', onSent });
        form.register('email').ref(input);
        return form;
      },
      { wrapper },
    );

    expect(input).toHaveFocus();
    hook.unmount();
    input.remove();
  });

  it('does not steal focus on mount for an empty form (AC-1)', () => {
    const input = document.createElement('input');
    document.body.append(input);
    const hook = renderHook(
      () => {
        const form = useForgotPasswordForm({ initialEmail: '', onSent });
        form.register('email').ref(input);
        return form;
      },
      { wrapper },
    );

    expect(input).not.toHaveFocus();
    hook.unmount();
    input.remove();
  });
});
