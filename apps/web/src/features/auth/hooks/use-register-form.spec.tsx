import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useRegisterForm } from './use-register-form';

const replace = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }));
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
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    </I18nProvider>
  );
}

async function renderFilled() {
  const hook = renderHook(() => useRegisterForm(), { wrapper });
  const text = { fullName: 'Ada Lovelace', email: 'ada@example.com', password: 'Abcdef1!' };
  await act(async () => {
    for (const [name, value] of Object.entries({
      ...text,
      passwordConfirmation: text.password,
    })) {
      await hook.result.current
        .register(name as 'fullName')
        .onChange({ target: { name, value }, type: 'change' });
    }
    await hook.result.current.register('acceptTerms').onChange({
      target: { name: 'acceptTerms', value: true },
      type: 'change',
    });
  });
  return hook;
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });

beforeEach(() => {
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  replace.mockReset();
  vi.stubGlobal('fetch', fetchMock);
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
