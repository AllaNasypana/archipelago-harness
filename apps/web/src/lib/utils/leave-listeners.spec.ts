import { attachLeaveListeners } from './leave-listeners';

function unload() {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}

describe('attachLeaveListeners', () => {
  it('prevents beforeunload only while attached (AC-4)', () => {
    expect(unload().defaultPrevented).toBe(false);
    const detach = attachLeaveListeners({ onBack: vi.fn() });

    expect(unload().defaultPrevented).toBe(true);

    detach();
    expect(unload().defaultPrevented).toBe(false);
  });

  it('calls onBack on popstate while attached, not after the remover ran (AC-1)', () => {
    const onBack = vi.fn();
    const detach = attachLeaveListeners({ onBack });

    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onBack).toHaveBeenCalledTimes(1);

    detach();
    window.dispatchEvent(new PopStateEvent('popstate'));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('removes both listeners when the remover runs twice (AC-4)', () => {
    const detach = attachLeaveListeners({ onBack: vi.fn() });

    detach();
    detach();

    expect(unload().defaultPrevented).toBe(false);
  });
});
