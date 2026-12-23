import { act, renderHook } from '@testing-library/react';
import { useComparedVersion } from './use-compared-version';

describe('useComparedVersion (US-06-11-web AC-2)', () => {
  it('starts on the Current version (AC-2)', () => {
    const { result } = renderHook(() => useComparedVersion());

    expect(result.current.isOriginal).toBe(false);
  });

  it('selects the Original version and then the Current again (AC-2)', () => {
    const { result } = renderHook(() => useComparedVersion());

    act(() => result.current.select(true));
    expect(result.current.isOriginal).toBe(true);

    act(() => result.current.select(false));
    expect(result.current.isOriginal).toBe(false);
  });

  it('keeps the choice when the same one is selected again (AC-2)', () => {
    const { result } = renderHook(() => useComparedVersion());

    act(() => result.current.select(true));
    act(() => result.current.select(true));

    expect(result.current.isOriginal).toBe(true);
  });
});
