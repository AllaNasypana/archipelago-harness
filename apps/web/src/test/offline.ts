import { onlineManager } from '@tanstack/react-query';

/** The browser goes offline: TanStack's online state and `navigator.onLine` both say so. */
export function goOffline() {
  onlineManager.setOnline(false);
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
}

/** The connection returns; `resetOnline` runs in `afterEach`. */
export function goOnline() {
  onlineManager.setOnline(true);
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
}

export function resetOnline() {
  onlineManager.setOnline(true);
  Reflect.deleteProperty(navigator, 'onLine');
}

/** What `fetch` does while the browser is offline. */
export const networkDown = () => Promise.reject(new TypeError('Failed to fetch'));

/** The requests that change data (POST, PUT, PATCH, DELETE); reads are allowed offline. */
export const writeCalls = (fetchMock: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fetchMock.mock.calls.filter(([, init]) => (init?.method ?? 'GET') !== 'GET');

/** Lets a request a returning connection would resume reach `fetch`. */
export const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 30));
