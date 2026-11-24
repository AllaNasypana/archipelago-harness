import { act, renderHook } from '@testing-library/react';
import { useSidebarCollapse } from './use-sidebar-collapse';

describe('useSidebarCollapse', () => {
  it.each([[true], [false]])('starts with the initial value %s (AC-2)', (initial) => {
    const { result } = renderHook(() => useSidebarCollapse(initial, vi.fn()));

    expect(result.current.isCollapsed).toBe(initial);
  });

  it('toggle flips the state before persist resolves, then calls persist with the new value (AC-2)', () => {
    const persist = vi.fn(() => new Promise<void>(() => {}));
    const { result } = renderHook(() => useSidebarCollapse(false, persist));

    act(() => result.current.toggle());

    expect(result.current.isCollapsed).toBe(true);
    expect(persist).toHaveBeenCalledExactlyOnceWith(true);
  });

  it('toggles back and persists each value (AC-2)', () => {
    const persist = vi.fn().mockResolvedValue(undefined);
    const { result } = renderHook(() => useSidebarCollapse(false, persist));

    act(() => result.current.toggle());
    act(() => result.current.toggle());

    expect(result.current.isCollapsed).toBe(false);
    expect(persist.mock.calls).toEqual([[true], [false]]);
  });

  it('neither throws nor reverts when persist rejects (AC-2)', async () => {
    const persist = vi.fn().mockRejectedValue(new Error('network'));
    const { result } = renderHook(() => useSidebarCollapse(false, persist));

    await act(async () => result.current.toggle());

    expect(result.current.isCollapsed).toBe(true);
  });

  it('neither throws nor reverts when persist throws synchronously (AC-2)', async () => {
    const persist = vi.fn(() => {
      throw new Error('boom');
    });
    const { result } = renderHook(() => useSidebarCollapse(false, persist));

    await act(async () => result.current.toggle());

    expect(result.current.isCollapsed).toBe(true);
  });
});
