import { reloadPage } from './reload-page';

const original = window.location;
const reload = vi.fn();

beforeEach(() => {
  reload.mockReset();
  Object.defineProperty(window, 'location', { configurable: true, value: { reload } });
});
afterEach(() => {
  Object.defineProperty(window, 'location', { configurable: true, value: original });
});

describe('reloadPage', () => {
  it('reloads the document once (AC-3)', () => {
    reloadPage();

    expect(reload).toHaveBeenCalledOnce();
  });
});
