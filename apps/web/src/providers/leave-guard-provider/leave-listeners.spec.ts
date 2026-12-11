import { attachBackListener, attachUnloadConfirm } from './leave-listeners';

function unload() {
  const event = new Event('beforeunload', { cancelable: true });
  window.dispatchEvent(event);
  return event;
}
const popstate = () => window.dispatchEvent(new PopStateEvent('popstate'));

describe('attachUnloadConfirm', () => {
  it('prevents beforeunload only while attached (AC-2)', () => {
    expect(unload().defaultPrevented).toBe(false);
    const detach = attachUnloadConfirm();

    expect(unload().defaultPrevented).toBe(true);

    detach();
    expect(unload().defaultPrevented).toBe(false);
  });

  it('removes the listener when the remover runs twice (AC-2)', () => {
    const detach = attachUnloadConfirm();

    detach();
    detach();

    expect(unload().defaultPrevented).toBe(false);
  });
});

describe('attachBackListener', () => {
  it('calls onBack on popstate while attached, not after the remover ran (AC-1)', () => {
    const onBack = vi.fn();
    const detach = attachBackListener(onBack);

    popstate();
    expect(onBack).toHaveBeenCalledTimes(1);

    detach();
    popstate();
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('is independent of the unload confirm: each remover leaves the other attached (AC-5)', () => {
    const onBack = vi.fn();
    const detachUnload = attachUnloadConfirm();
    const detachBack = attachBackListener(onBack);

    detachBack();
    expect(unload().defaultPrevented).toBe(true);
    popstate();
    expect(onBack).not.toHaveBeenCalled();

    detachUnload();
    expect(unload().defaultPrevented).toBe(false);
  });
});
