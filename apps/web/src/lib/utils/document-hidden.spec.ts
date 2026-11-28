import {
  getDocumentHidden,
  getServerDocumentHidden,
  subscribeDocumentHidden,
} from './document-hidden';

let hidden = false;
beforeEach(() => {
  hidden = false;
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
});
afterEach(() => {
  Reflect.deleteProperty(document, 'hidden');
});

describe('document hidden store (AC-2, A1)', () => {
  it('reads document.hidden', () => {
    expect(getDocumentHidden()).toBe(false);
    hidden = true;
    expect(getDocumentHidden()).toBe(true);
  });

  it('reports not hidden on the server', () => {
    expect(getServerDocumentHidden()).toBe(false);
  });

  it('calls the subscriber on visibilitychange until it unsubscribes', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeDocumentHidden(onChange);

    document.dispatchEvent(new Event('visibilitychange'));
    expect(onChange).toHaveBeenCalledTimes(1);

    unsubscribe();
    document.dispatchEvent(new Event('visibilitychange'));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
