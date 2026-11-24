import { act, renderHook } from '@testing-library/react';
import { usePasswordVisibility } from './use-password-visibility';

describe('usePasswordVisibility', () => {
  it('starts hidden (AC-2)', () => {
    const { result } = renderHook(() => usePasswordVisibility());

    expect(result.current.isVisible).toBe(false);
  });

  it('toggle shows, then hides again (AC-2)', () => {
    const { result } = renderHook(() => usePasswordVisibility());

    act(() => result.current.toggle());
    expect(result.current.isVisible).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.isVisible).toBe(false);
  });
});
