import { render, renderHook } from '@testing-library/react';
import { Activity, type ReactNode } from 'react';
import { fakeLeaveGuard, guardWrapper } from '@/test/fake-leave-guard';
import { useUnsavedChangesGuard } from './use-unsaved-changes-guard';

type Props = { isDirty: boolean; onDiscard?: () => void };

function renderGuardHook(initial: Props) {
  const guard = fakeLeaveGuard();
  const Wrapper = guardWrapper(guard);
  const view = renderHook(
    ({ isDirty, onDiscard = () => {} }: Props) => useUnsavedChangesGuard(isDirty, onDiscard),
    { initialProps: initial, wrapper: Wrapper },
  );
  return { guard, ...view };
}

describe('useUnsavedChangesGuard', () => {
  it('arms the guard when dirty and disarms it on unmount (AC-1)', () => {
    const { guard, unmount } = renderGuardHook({ isDirty: true });

    expect(guard.arm).toHaveBeenCalledTimes(1);
    expect(guard.leave).not.toHaveBeenCalled();

    unmount();
    expect(guard.disarm).toHaveBeenCalledTimes(1);
  });

  it('leaves once when the values return to the opening ones (AC-5, AC-7)', () => {
    const { guard, rerender } = renderGuardHook({ isDirty: true });

    rerender({ isDirty: false });

    expect(guard.leave).toHaveBeenCalledTimes(1);
    expect(guard.disarm).toHaveBeenCalledTimes(1);
    rerender({ isDirty: true });
    expect(guard.arm).toHaveBeenCalledTimes(2);
    rerender({ isDirty: false });
    expect(guard.leave).toHaveBeenCalledTimes(2);
  });

  it('leaves on mount when clean, which pops a sentinel left by a confirmed reload (D3)', () => {
    const { guard } = renderGuardHook({ isDirty: false });

    expect(guard.leave).toHaveBeenCalledTimes(1);
    expect(guard.arm).not.toHaveBeenCalled();
  });

  it('does not arm again for a new onDiscard closure; the armed one calls the latest (D3)', () => {
    const first = vi.fn();
    const second = vi.fn();
    const { guard, rerender } = renderGuardHook({ isDirty: true, onDiscard: first });

    rerender({ isDirty: true, onDiscard: second });
    vi.mocked(guard.arm).mock.calls[0]?.[0]();

    expect(guard.arm).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(first).not.toHaveBeenCalled();
  });

  it('only disarms when Activity hides the page, and arms again when it shows (AC-5)', () => {
    const guard = fakeLeaveGuard();
    const Wrapper = guardWrapper(guard);
    function Page() {
      useUnsavedChangesGuard(true, () => {});
      return null;
    }
    const tree = (mode: 'visible' | 'hidden'): ReactNode => (
      <Wrapper>
        <Activity mode={mode}>
          <Page />
        </Activity>
      </Wrapper>
    );
    const { rerender } = render(tree('visible'));
    expect(guard.arm).toHaveBeenCalledTimes(1);

    rerender(tree('hidden'));
    expect(guard.disarm).toHaveBeenCalledTimes(1);
    expect(guard.leave).not.toHaveBeenCalled();

    rerender(tree('visible'));
    expect(guard.arm).toHaveBeenCalledTimes(2);
  });
});

describe('useUnsavedChangesGuard scope (US-04-04-web AC-6)', () => {
  it('arms the guard with the page scope by default (AC-6)', () => {
    const { guard } = renderGuardHook({ isDirty: true });

    expect(guard.arm).toHaveBeenCalledWith(expect.any(Function), 'page');
  });

  it('forwards the dialog scope to arm (AC-6)', () => {
    const guard = fakeLeaveGuard();
    const Wrapper = guardWrapper(guard);

    renderHook(() => useUnsavedChangesGuard(true, () => {}, 'dialog'), { wrapper: Wrapper });

    expect(guard.arm).toHaveBeenCalledTimes(1);
    expect(guard.arm).toHaveBeenCalledWith(expect.any(Function), 'dialog');
  });
});
