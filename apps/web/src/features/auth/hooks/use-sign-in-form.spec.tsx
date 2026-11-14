import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useSignInForm } from './use-sign-in-form';

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: vi.fn() }) }));

const fetchMock = vi.fn<typeof fetch>();

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient();
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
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

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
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
