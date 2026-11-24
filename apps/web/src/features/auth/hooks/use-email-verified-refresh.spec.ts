import { renderHook } from '@testing-library/react';
import { useEmailVerifiedRefresh } from './use-email-verified-refresh';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));

class FakeChannel {
  static instances: FakeChannel[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  isClosed = false;
  constructor(readonly name: string) {
    FakeChannel.instances.push(this);
  }
  close() {
    this.isClosed = true;
  }
}

beforeEach(() => {
  refresh.mockReset();
  FakeChannel.instances = [];
  vi.stubGlobal('BroadcastChannel', FakeChannel);
});
afterEach(() => vi.unstubAllGlobals());

describe('useEmailVerifiedRefresh', () => {
  it('refreshes the page when another tab verifies the email', () => {
    renderHook(() => useEmailVerifiedRefresh());
    const [channel] = FakeChannel.instances;

    expect(channel?.name).toBe('archipelago-session');
    channel?.onmessage?.({ data: 'email-verified' });
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('ignores other messages on the channel', () => {
    renderHook(() => useEmailVerifiedRefresh());
    FakeChannel.instances[0]?.onmessage?.({ data: 'signed-out' });
    expect(refresh).not.toHaveBeenCalled();
  });

  it('closes the channel on unmount', () => {
    const { unmount } = renderHook(() => useEmailVerifiedRefresh());
    unmount();
    expect(FakeChannel.instances[0]?.isClosed).toBe(true);
  });

  it('does nothing where BroadcastChannel is missing', () => {
    vi.stubGlobal('BroadcastChannel', undefined);
    expect(() => renderHook(() => useEmailVerifiedRefresh())).not.toThrow();
  });
});
