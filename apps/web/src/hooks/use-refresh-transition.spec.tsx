import { act, renderHook } from '@testing-library/react';
import { getRereadSnapshot } from '@/lib/utils/page-reread-store';
import { useRefreshTransition } from './use-refresh-transition';

describe('useRefreshTransition (AC-2)', () => {
  it('holds the page re-read while its transition is pending and releases it when settled (AC-2)', async () => {
    let finish!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const { result } = renderHook(() => useRefreshTransition());
    expect(result.current[0]).toBe(false);
    expect(getRereadSnapshot().isHeld).toBe(false);

    act(() => {
      result.current[1](async () => {
        await gate;
      });
    });

    expect(result.current[0]).toBe(true);
    expect(getRereadSnapshot().isHeld).toBe(true);

    await act(async () => {
      finish();
      await gate;
    });

    expect(result.current[0]).toBe(false);
    expect(getRereadSnapshot().isHeld).toBe(false);
  });
});
