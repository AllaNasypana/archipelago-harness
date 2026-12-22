import { act, render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useVersionSnapshot } from './use-version-snapshot';

function Harness() {
  const { openNumber, headingRef, toggle } = useVersionSnapshot();
  return (
    <>
      <button type="button" onClick={() => toggle(1)}>
        one
      </button>
      <button type="button" onClick={() => toggle(2)}>
        two
      </button>
      {openNumber !== null ? (
        <h3 ref={headingRef} tabIndex={-1}>
          Snapshot {openNumber}
        </h3>
      ) : null}
    </>
  );
}

describe('useVersionSnapshot (US-06-10-web AC-2, AC-3)', () => {
  it('starts with nothing open (AC-3)', () => {
    const { result } = renderHook(() => useVersionSnapshot());

    expect(result.current.openNumber).toBeNull();
  });

  it('opens a version, closes it on the same toggle and switches on another (AC-3)', () => {
    const { result } = renderHook(() => useVersionSnapshot());

    act(() => result.current.toggle(2));
    expect(result.current.openNumber).toBe(2);

    act(() => result.current.toggle(1));
    expect(result.current.openNumber).toBe(1);

    act(() => result.current.toggle(1));
    expect(result.current.openNumber).toBeNull();
  });

  it('focuses the heading once the snapshot renders, on an open and on a switch (AC-2, AC-3)', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.click(screen.getByRole('button', { name: 'two' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Snapshot 2' })).toHaveFocus());

    await user.click(screen.getByRole('button', { name: 'one' }));
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Snapshot 1' })).toHaveFocus());
  });

  it('leaves the focus on the clicked button when the snapshot closes (AC-3)', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    await user.click(screen.getByRole('button', { name: 'two' }));
    await user.click(screen.getByRole('button', { name: 'two' }));

    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByRole('button', { name: 'two' })).toHaveFocus();
  });
});
