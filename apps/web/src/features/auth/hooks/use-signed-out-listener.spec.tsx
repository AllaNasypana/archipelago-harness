import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { useSignedOutListener } from './use-signed-out-listener';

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

function renderListener(locale: Locale = 'en') {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      {children}
    </I18nProvider>
  );
  return renderHook(() => useSignedOutListener(), { wrapper });
}

beforeEach(() => {
  FakeChannel.instances = [];
  replace.mockReset();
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
});
