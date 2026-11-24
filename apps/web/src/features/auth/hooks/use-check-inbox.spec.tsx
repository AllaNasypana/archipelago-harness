import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider } from '@/features/i18n';
import { useCheckInbox } from './use-check-inbox';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const fetchMock = vi.fn<typeof fetch>();
const showMock = vi.mocked(showErrorToast);
const dismissMock = vi.mocked(dismissErrorToast);
const EMAIL = 'a@b.c';

function wrapper({ children }: { children: ReactNode }) {
  return (
    <I18nProvider locale="en" messages={getMessages('en')}>
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    </I18nProvider>
  );
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
type Hook = ReturnType<typeof renderInbox>;
const renderInbox = () => renderHook(() => useCheckInbox(EMAIL), { wrapper });
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
const resend = (hook: Hook) =>
  act(async () => {
    await hook.result.current.handleResend();
  });
/** Renders the hook and lets the initial 60 s wait run out, so Resend is available. */
async function renderReady() {
  const hook = renderInbox();
  await advance(61_000);
  return hook;
}
const lastBody = () =>
  JSON.parse((fetchMock.mock.calls.at(-1)?.[1] as RequestInit).body as string) as unknown;

beforeEach(() => {
  vi.useFakeTimers();
  showMock.mockReset();
  dismissMock.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('useCheckInbox countdown (AC-5)', () => {
  it('is waiting from the start with 60 seconds and counts down (AC-5)', async () => {
    const hook = renderInbox();

    expect(hook.result.current.isWaiting).toBe(true);
    expect(hook.result.current.seconds).toBe(60);

    await advance(10_000);

    expect(hook.result.current.seconds).toBe(50);
  });

  it('sends nothing before the wait is over (AC-5)', async () => {
    const hook = renderInbox();
    await advance(30_000);

    await resend(hook);

    expect(fetchMock).not.toHaveBeenCalled();
    expect(showMock).not.toHaveBeenCalled();
  });

  it('is available after 60 s and sends the same email (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const hook = await renderReady();
    expect(hook.result.current.isWaiting).toBe(false);

    await resend(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(lastBody()).toEqual({ email: EMAIL, locale: 'en' });
  });

  it('shows an info toast on 204 and restarts the 60 s (AC-5)', async () => {
    fetchMock.mockResolvedValue(bff(204));
    const hook = await renderReady();

    await resend(hook);

    expect(showMock).toHaveBeenCalledTimes(1);
    expect(showMock).toHaveBeenCalledWith({ tone: 'info', title: 'We sent a new link.' });
    expect(hook.result.current.isWaiting).toBe(true);
    expect(hook.result.current.seconds).toBe(60);
  });
});

describe('useCheckInbox submit guard (AC-4)', () => {
  it('sends one request for two calls in one tick (AC-4)', async () => {
    fetchMock.mockReturnValue(new Promise(() => {}));
    const hook = await renderReady();

    await act(async () => {
      void hook.result.current.handleResend();
      void hook.result.current.handleResend();
      await vi.advanceTimersByTimeAsync(50);
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(hook.result.current.isPending).toBe(true);
  });

  it.each([
    [
      'ok',
      () => bff(204),
      async (hook: Hook) => {
        await advance(61_000);
        expect(hook.result.current.isWaiting).toBe(false);
      },
    ],
    ['a 429 without Retry-After', () => bff(429, { code: 'rate_limited' }), async () => {}],
    ['a 500', () => bff(500, { code: 'unexpected' }), async () => {}],
  ])('releases the lock after %s (AC-4)', async (_name, reply, waitAfter) => {
    fetchMock.mockImplementation(async () => reply());
    const hook = await renderReady();

    await resend(hook);
    await waitAfter(hook);
    await resend(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe('useCheckInbox failures (AC-6)', () => {
  it('shows a warning toast and restarts the countdown from Retry-After (AC-6)', async () => {
    fetchMock.mockResolvedValue(bff(429, { code: 'rate_limited' }, { 'Retry-After': '45' }));
    const hook = await renderReady();

    await resend(hook);

    expect(showMock).toHaveBeenCalledWith({ tone: 'warning', title: 'Too many reset requests.' });
    expect(hook.result.current.isWaiting).toBe(true);
    expect(hook.result.current.seconds).toBe(45);
  });

  it.each([
    ['missing', undefined],
    ['invalid', 'soon'],
  ])(
    'shows the wait-a-moment description, no countdown and Resend enabled for a %s Retry-After (AC-6)',
    async (_name, header) => {
      fetchMock.mockResolvedValue(
        bff(429, { code: 'rate_limited' }, header === undefined ? {} : { 'Retry-After': header }),
      );
      const hook = await renderReady();

      await resend(hook);

      expect(showMock).toHaveBeenCalledWith({
        tone: 'warning',
        title: 'Too many reset requests.',
        description: 'Please wait a moment before trying again.',
      });
      expect(hook.result.current.isWaiting).toBe(false);
    },
  );

  it.each([
    ['a 500', () => Promise.resolve(bff(500, { code: 'unexpected' }))],
    ['a network failure', () => Promise.reject(new TypeError('network'))],
    [
      'a 400 validation_failed',
      () =>
        Promise.resolve(
          bff(400, { code: 'validation_failed', fieldErrors: { email: ['is_email'] } }),
        ),
    ],
  ])(
    'shows a destructive unexpected toast and keeps Resend enabled for %s (AC-6)',
    async (_name, reply) => {
      fetchMock.mockImplementation(reply);
      const hook = await renderReady();

      await resend(hook);

      expect(showMock).toHaveBeenCalledTimes(1);
      expect(showMock).toHaveBeenCalledWith({
        tone: 'destructive',
        title: 'Something went wrong. Please try again.',
      });
      expect(hook.result.current.isWaiting).toBe(false);
    },
  );

  it('dismisses the previous toast at the next resend (AC-6)', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(bff(500, { code: 'unexpected' })));
    showMock.mockReturnValueOnce('t1').mockReturnValueOnce('t2');
    const hook = await renderReady();
    await resend(hook);
    dismissMock.mockClear();

    await resend(hook);

    expect(dismissMock).toHaveBeenCalledWith('t1');
  });
});
