import { renderHook } from '@testing-library/react';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { useRereadHold } from './use-reread-hold';

const isHeld = () => getRereadSnapshot().isHeld;

describe('useRereadHold (AC-2)', () => {
  it('holds while active and releases when it turns inactive (AC-2)', () => {
    const { rerender } = renderHook(({ active }) => useRereadHold(active), {
      initialProps: { active: true },
    });
    expect(isHeld()).toBe(true);

    rerender({ active: false });

    expect(isHeld()).toBe(false);
  });

  it('does not hold while inactive (AC-2)', () => {
    renderHook(() => useRereadHold(false));

    expect(isHeld()).toBe(false);
  });

  it('releases on unmount (AC-2)', () => {
    const { unmount } = renderHook(() => useRereadHold(true));
    expect(isHeld()).toBe(true);

    unmount();

    expect(isHeld()).toBe(false);
  });

  it('keeps two instances independent: the page stays held until both release (AC-2)', () => {
    const first = renderHook(() => useRereadHold(true));
    const second = renderHook(() => useRereadHold(true));

    first.unmount();
    expect(isHeld()).toBe(true);

    second.unmount();
    expect(isHeld()).toBe(false);
  });
});
