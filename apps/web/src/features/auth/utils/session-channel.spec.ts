import { broadcastEmailVerified, broadcastSignedOut, onSessionMessage } from './session-channel';

class FakeChannel {
  static instances: FakeChannel[] = [];
  onmessage: ((event: { data: unknown }) => void) | null = null;
  posted: unknown[] = [];
  isClosed = false;
  constructor(readonly name: string) {
    FakeChannel.instances.push(this);
  }
  postMessage(message: unknown) {
    this.posted.push(message);
  }
  close() {
    this.isClosed = true;
  }
}

beforeEach(() => {
  FakeChannel.instances = [];
  vi.stubGlobal('BroadcastChannel', FakeChannel);
});
afterEach(() => vi.unstubAllGlobals());

describe('session channel', () => {
  it.each([
    ['signed-out', broadcastSignedOut],
    ['email-verified', broadcastEmailVerified],
  ])('posts %s once on the session channel and closes it', (message, broadcast) => {
    broadcast();

    const [channel] = FakeChannel.instances;
    expect(channel?.name).toBe('archipelago-session');
    expect(channel?.posted).toEqual([message]);
    expect(channel?.isClosed).toBe(true);
  });

  it('calls the handler for its own message only', () => {
    const handler = vi.fn();
    onSessionMessage('email-verified', handler);

    FakeChannel.instances[0]?.onmessage?.({ data: 'signed-out' });
    expect(handler).not.toHaveBeenCalled();
    FakeChannel.instances[0]?.onmessage?.({ data: 'email-verified' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('closes the channel when the listener is removed', () => {
    const stop = onSessionMessage('signed-out', vi.fn());
    stop();
    expect(FakeChannel.instances[0]?.isClosed).toBe(true);
  });

  it('does nothing where BroadcastChannel is missing', () => {
    vi.stubGlobal('BroadcastChannel', undefined);

    expect(() => broadcastSignedOut()).not.toThrow();
    expect(() => onSessionMessage('signed-out', vi.fn())()).not.toThrow();
  });
});
