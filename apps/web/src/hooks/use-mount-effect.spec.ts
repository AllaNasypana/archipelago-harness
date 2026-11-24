import { renderHook } from '@testing-library/react';
import { useMountEffect } from './use-mount-effect';

describe('useMountEffect', () => {
  it('runs the effect once, however often the component re-renders', () => {
    const effect = vi.fn();
    const { rerender } = renderHook(() => useMountEffect(effect));
    rerender();
    rerender();
    expect(effect).toHaveBeenCalledTimes(1);
  });
});
