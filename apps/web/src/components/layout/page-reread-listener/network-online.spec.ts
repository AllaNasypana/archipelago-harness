import { getOnline, getServerOnline, subscribeOnline } from './network-online';

let online = true;
beforeEach(() => {
  online = true;
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
});
afterEach(() => {
  Reflect.deleteProperty(navigator, 'onLine');
});

describe('network online store (AC-5)', () => {
  it('reads navigator.onLine', () => {
    expect(getOnline()).toBe(true);
    online = false;
    expect(getOnline()).toBe(false);
  });

  it('reports online on the server', () => {
    expect(getServerOnline()).toBe(true);
  });

  it('calls the subscriber on online and offline until it unsubscribes', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeOnline(onChange);

    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    expect(onChange).toHaveBeenCalledTimes(2);

    unsubscribe();
    window.dispatchEvent(new Event('offline'));
    window.dispatchEvent(new Event('online'));
    expect(onChange).toHaveBeenCalledTimes(2);
  });
});
