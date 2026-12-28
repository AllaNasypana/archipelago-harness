import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useLeaveGuard } from '@/hooks/use-leave-guard';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { isUnloadPrevented } from '@/test/is-unload-prevented';
import { useRegisterForm } from './use-register-form';

const replace = vi.fn();
vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);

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
  const hook = renderHook(() => useRegisterForm(), { wrapper });
  await fill(hook.result.current.register);
  return hook;
}

async function fill(register: ReturnType<typeof useRegisterForm>['register']) {
  const text = { fullName: 'Ada Lovelace', email: 'ada@example.com', password: 'Abcdef1!' };
  await act(async () => {
    for (const [name, value] of Object.entries({
      ...text,
      passwordConfirmation: text.password,
    })) {
      await register(name as 'fullName').onChange({ target: { name, value }, type: 'change' });
    }
    await register('acceptTerms').onChange({
      target: { name: 'acceptTerms', value: true },
      type: 'change',
    });
  });
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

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

describe('useRegisterForm submit guard (AC-4)', () => {
  it('sends one request for two synchronous submits in one tick', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const { result } = await renderFilled();

    await act(async () => {
      void result.current.onSubmit();
      void result.current.onSubmit();
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/auth/register');
  });

  it('sends nothing after a successful registration and stays loading', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });
    expect(replace).toHaveBeenCalledWith('/en/welcome');
    expect(result.current.isLoading).toBe(true);
    await act(async () => {
      await result.current.onSubmit();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.current.isLoading).toBe(true);
  });

  it('sends nothing while a rate-limit wait is running (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }));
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

describe('useRegisterForm outcomes (AC-5, AC-6)', () => {
  it('reports session_not_established and shows no toast (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(500, { code: 'session_not_established' }));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(result.current.isSessionNotEstablished).toBe(true);
    expect(showMock).not.toHaveBeenCalled();
    expect(replace).not.toHaveBeenCalled();
  });

  it('shows the warning toast without a description for a 429 with Retry-After (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(showMock).toHaveBeenCalledWith({
      tone: 'warning',
      title: 'Too many registration attempts.',
    });
  });

  it('shows a destructive toast when fetch rejects (AC-6)', async () => {
    fetchMock.mockRejectedValue(new TypeError('network'));
    const { result } = await renderFilled();

    await act(async () => {
      await result.current.onSubmit();
    });

    expect(showMock).toHaveBeenCalledWith({
      tone: 'destructive',
      title: 'Something went wrong. Please try again.',
    });
  });
});

describe('useRegisterForm and the leave guard (US-08-13-web AC-1)', () => {
  it('disarms the guard before the new document is opened (AC-1)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const { result } = renderHook(() => ({ form: useRegisterForm(), guard: useLeaveGuard() }), {
      wrapper,
    });
    await fill(result.current.form.register);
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
