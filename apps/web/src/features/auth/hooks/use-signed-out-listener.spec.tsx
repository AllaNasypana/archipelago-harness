import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useSignedOutListener } from './use-signed-out-listener';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';

const original = window.location;
const replace = vi.fn();

class FakeChannel {
  static instances: FakeChannel[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  closed = false;
  constructor(readonly name: string) {
    FakeChannel.instances.push(this);
  }
  postMessage() {}
  close() {
    this.closed = true;
  }
}

const guard = fakeLeaveGuard();
const GuardWrapper = guardWrapper(guard);

function renderListener(locale: Locale = 'en') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <GuardWrapper>{children}</GuardWrapper>
    </I18nProvider>
  );
  return renderHook(() => useSignedOutListener(), { wrapper });
}

beforeEach(() => {
  FakeChannel.instances = [];
  replace.mockReset();
  vi.mocked(guard.disarm).mockClear();
  vi.mocked(guard.request).mockClear();
  vi.mocked(guard.leave).mockClear();
  vi.stubGlobal('BroadcastChannel', FakeChannel);
  Object.defineProperty(window, 'location', {
    configurable: true,
    value: { pathname: '/uk/goals', search: '', replace },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('useSignedOutListener', () => {
  it('opens the archipelago-session channel (AC-6)', () => {
    renderListener();

    expect(FakeChannel.instances).toHaveLength(1);
    expect(FakeChannel.instances[0]?.name).toBe('archipelago-session');
  });

  it.each([
    ['en', '/en/login?signed-out=1'],
    ['uk', '/uk/login?signed-out=1'],
  ] as const)(
    'replaces the page with Login in %s on a signed-out message (AC-6)',
    (locale, path) => {
      renderListener(locale);

      FakeChannel.instances[0]?.onmessage?.({ data: 'signed-out' });

      expect(replace).toHaveBeenCalledExactlyOnceWith(path);
    },
  );

  it.each([
    ['another string', 'other'],
    ['an object', {}],
    ['null', null],
  ])('ignores %s (AC-6)', (_name, data) => {
    renderListener();

    FakeChannel.instances[0]?.onmessage?.({ data });

    expect(replace).not.toHaveBeenCalled();
  });

  it('closes the channel on unmount (AC-6)', () => {
    const { unmount } = renderListener();

    unmount();

    expect(FakeChannel.instances[0]?.closed).toBe(true);
  });

  it('renders without error and does not navigate when BroadcastChannel is undefined (AC-6)', () => {
    vi.stubGlobal('BroadcastChannel', undefined);

    expect(() => renderListener()).not.toThrow();
    expect(replace).not.toHaveBeenCalled();
  });

  it('disarms the leave guard before replacing the page, with no dialog (AC-5)', () => {
    renderListener();

    FakeChannel.instances[0]?.onmessage?.({ data: 'signed-out' });

    expect(guard.disarm).toHaveBeenCalledTimes(1);
    expect(vi.mocked(guard.disarm).mock.invocationCallOrder[0]).toBeLessThan(
      replace.mock.invocationCallOrder[0] as number,
    );
    expect(guard.request).not.toHaveBeenCalled();
    expect(guard.leave).not.toHaveBeenCalled();
  });

  it('does not disarm for a message it ignores (AC-5)', () => {
    renderListener();

    FakeChannel.instances[0]?.onmessage?.({ data: 'other' });
    expect(guard.disarm).not.toHaveBeenCalled();

    FakeChannel.instances[0]?.onmessage?.({ data: 'signed-out' });
    expect(guard.disarm).toHaveBeenCalledTimes(1);
  });
});
