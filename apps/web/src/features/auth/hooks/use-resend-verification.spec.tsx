import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { dismissErrorToast, showErrorToast } from '@/components/ui/error-toast';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useResendVerification } from './use-resend-verification';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';

vi.mock('@/components/ui/error-toast', () => ({
  showErrorToast: vi.fn(),
  dismissErrorToast: vi.fn(),
}));

const original = window.location;
const events: string[] = [];
const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
const replace = vi.fn();
const fetchMock = vi.fn<typeof fetch>();
const HEADING_ID = 'account-email-heading';
let heading: HTMLHeadingElement;
let toastCount = 0;

function renderResend(locale: Locale = 'en') {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  return renderHook(() => useResendVerification(), { wrapper });
}

const bff = (status: number, body?: unknown, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers });
const press = (hook: ReturnType<typeof renderResend>) =>
  act(async () => {
    await hook.result.current.handleResend();
  });

beforeEach(() => {
  events.length = 0;
  toastCount = 0;
  refresh.mockReset().mockImplementation(() => {
    events.push(`refresh focused=${document.activeElement === heading}`);
  });
  replace.mockReset();
  fetchMock.mockReset();
  vi.mocked(showErrorToast)
    .mockReset()
    .mockImplementation((content) => {
      events.push(`toast ${content.tone} ${content.title}`);
      return `toast-${++toastCount}`;
    });
  vi.mocked(dismissErrorToast).mockReset();
  vi.stubGlobal('fetch', fetchMock);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/en/account', search: '', replace },
  });
  heading = document.createElement('h2');
  heading.id = HEADING_ID;
  heading.tabIndex = -1;
  document.body.append(heading);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
  heading.remove();
});

describe('useResendVerification already verified (AC-2)', () => {
  it('focuses the heading, then refreshes, then shows the info toast, in that order', async () => {
    fetchMock.mockImplementation(async () => bff(409, { code: 'email_already_verified' }));
    const hook = renderResend();

    await press(hook);

    expect(events).toEqual(['refresh focused=true', 'toast info Your email is already verified.']);
    expect(refresh).toHaveBeenCalledTimes(1);
    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({
      tone: 'info',
      title: 'Your email is already verified.',
    });
  });

  it('shows the Ukrainian info text in uk (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(409, { code: 'email_already_verified' }));

    await press(renderResend('uk'));

    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({
      tone: 'info',
      title: 'Вашу електронну адресу вже підтверджено.',
    });
  });

  it('does not dismiss the info toast when the hook unmounts (D6)', async () => {
    fetchMock.mockImplementation(async () => bff(409, { code: 'email_already_verified' }));
    const hook = renderResend();
    await press(hook);

    hook.unmount();

    expect(dismissErrorToast).not.toHaveBeenCalledWith('toast-1');
  });

  it('keeps the lock: a second press sends nothing (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(409, { code: 'email_already_verified' }));
    const hook = renderResend();

    await press(hook);
    await press(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('useResendVerification lock and toasts (AC-2, AC-3)', () => {
  it('releases the lock after an unexpected failure: the next press posts again (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const hook = renderResend();

    await press(hook);
    await press(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('dismisses the toast of the previous press at the start of the next one (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const hook = renderResend();

    await press(hook);
    expect(showErrorToast).toHaveBeenCalledTimes(1);
    expect(dismissErrorToast).not.toHaveBeenCalled();
    await press(hook);

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
    expect(showErrorToast).toHaveBeenCalledTimes(2);
    expect(showErrorToast).toHaveBeenLastCalledWith({
      tone: 'destructive',
      title: getMessages('en').errors.unexpected,
    });
  });

  it('dismisses its own toast on unmount (AC-2)', async () => {
    fetchMock.mockImplementation(async () => bff(500, { code: 'unexpected' }));
    const hook = renderResend();
    await press(hook);

    hook.unmount();

    expect(dismissErrorToast).toHaveBeenCalledWith('toast-1');
  });

  it('keeps the lock after a session end: a second press sends nothing (AC-6)', async () => {
    fetchMock.mockImplementation(async () => bff(401, { code: 'session_expired' }));
    const hook = renderResend();

    await press(hook);
    await press(hook);

    expect(replace).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('returns hintId, a stable non-empty id (D7)', () => {
    const hook = renderResend();
    const first = hook.result.current.hintId;

    hook.rerender();

    expect(first).not.toBe('');
    expect(hook.result.current.hintId).toBe(first);
  });
});

describe('useResendVerification countdown state (AC-3)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(async () => {
    await act(() => vi.advanceTimersByTimeAsync(50));
  });
  const tick = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  it('shows isSent and isWaiting with 60 seconds after a 204, both ending with the wait (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(204));
    const hook = renderResend();

    await press(hook);

    expect(hook.result.current).toMatchObject({ isSent: true, isWaiting: true, seconds: 60 });
    await tick(60_000);
    expect(hook.result.current).toMatchObject({ isSent: false, isWaiting: false });
  });

  it('releases the lock after the wait and returns isSent false after a following 429 (AC-3)', async () => {
    fetchMock.mockImplementationOnce(async () => bff(204));
    const hook = renderResend();
    await press(hook);
    await tick(60_000);
    fetchMock.mockImplementation(async () =>
      bff(429, { code: 'rate_limited' }, { 'Retry-After': '5' }),
    );

    await press(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    await waitFor(() =>
      expect(hook.result.current).toMatchObject({ isSent: false, isWaiting: true, seconds: 5 }),
    );
    expect(showErrorToast).toHaveBeenCalledWith({
      tone: 'warning',
      title: 'Please wait before requesting another email.',
    });
  });

  it('releases the lock after a rate limit: a press after the wait posts again (AC-3)', async () => {
    fetchMock.mockImplementation(async () =>
      bff(429, { code: 'rate_limited' }, { 'Retry-After': '1' }),
    );
    const hook = renderResend();
    await press(hook);
    await press(hook);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await tick(1000);
    await press(hook);

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not post for a press during the wait even after the lock was released (AC-3)', async () => {
    fetchMock.mockImplementation(async () => bff(204));
    const hook = renderResend();
    await press(hook);

    await tick(10_000);
    await press(hook);

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
