import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useLoadMoreFocus } from './use-load-more-focus';

type Props = { listKey?: string; isFetching?: boolean; hasMore?: boolean; count?: number };

/** A list root with `count` rows and a Load More control; clicking it plans the focus. */
function Harness({ listKey = 'a', isFetching = false, hasMore = true, count = 3 }: Props) {
  const { rootRef, planFocus } = useLoadMoreFocus({
    key: listKey,
    isFetching,
    hasMore,
    count,
  });
  return (
    <>
      <button type="button">Other control</button>
      <div ref={rootRef}>
        <table>
          <tbody>
            {Array.from({ length: count }, (_, i) => (
              <tr key={i}>
                <th scope="row">
                  <a href={`/p/${i}`}>Row {i + 1}</a>
                </th>
                <td>
                  <a href={`/p/${i}/edit`}>Edit {i + 1}</a>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" onClick={planFocus}>
          Load more
        </button>
      </div>
    </>
  );
}

/** Focus on the control, click it (plans the focus), then the load runs and ends with the new props. */
async function loadWith(first: Props, loaded: Props, mid: Props = {}) {
  const view = render(<Harness {...first} />);
  const control = screen.getByRole('button', { name: 'Load more' });
  act(() => control.focus());
  fireEvent.click(control);
  view.rerender(<Harness {...first} {...mid} isFetching />);
  view.rerender(<Harness {...first} {...loaded} isFetching={false} />);
  return { view, control };
}

describe('useLoadMoreFocus (AC-2, D-03-44)', () => {
  it('moves the focus to the name link of the first new row after the last page, when it was on Load more (AC-2)', async () => {
    await loadWith({ count: 3 }, { count: 5, hasMore: false });

    await waitFor(() => expect(screen.getByRole('link', { name: 'Row 4' })).toHaveFocus());
  });

  it('stays on the control while pages remain (AC-2)', async () => {
    const { control } = await loadWith({ count: 3 }, { count: 5, hasMore: true });

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(control).toHaveFocus();
    expect(screen.getByRole('link', { name: 'Row 4' })).not.toHaveFocus();
  });

  it('does nothing while the load is still running (AC-2)', async () => {
    const view = render(<Harness count={3} />);
    const control = screen.getByRole('button', { name: 'Load more' });
    act(() => control.focus());
    fireEvent.click(control);

    view.rerender(<Harness count={5} hasMore={false} isFetching />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(screen.getByRole('link', { name: 'Row 4' })).not.toHaveFocus();
  });

  it('plans nothing when the focus was not on Load more (AC-2)', async () => {
    const view = render(<Harness count={3} />);
    const other = screen.getByRole('button', { name: 'Other control' });
    act(() => other.focus());
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    view.rerender(<Harness count={3} isFetching />);
    view.rerender(<Harness count={5} hasMore={false} />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(other).toHaveFocus();
  });

  it('plans nothing when the focus was on a row link and the click did not take it (AC-2)', async () => {
    const view = render(<Harness count={3} />);
    const link = screen.getByRole('link', { name: 'Edit 1' });
    act(() => link.focus());
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }));

    view.rerender(<Harness count={3} isFetching />);
    view.rerender(<Harness count={5} hasMore={false} />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(link).toHaveFocus();
  });

  it('leaves the focus alone when it moved to another control during the load (AC-2)', async () => {
    const view = render(<Harness count={3} />);
    const control = screen.getByRole('button', { name: 'Load more' });
    act(() => control.focus());
    fireEvent.click(control);
    const other = screen.getByRole('button', { name: 'Other control' });

    act(() => other.focus());
    view.rerender(<Harness count={3} isFetching />);
    view.rerender(<Harness count={5} hasMore={false} />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(other).toHaveFocus();
  });

  it('leaves the focus on the body when it dropped there during the load (AC-2)', async () => {
    const view = render(<Harness count={3} />);
    const control = screen.getByRole('button', { name: 'Load more' });
    act(() => control.focus());
    fireEvent.click(control);

    act(() => control.blur());
    await act(async () => {});
    view.rerender(<Harness count={3} isFetching />);
    view.rerender(<Harness count={5} hasMore={false} />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(document.body).toHaveFocus();
  });

  it('drops the plan when the list key changed during the load (AC-3)', async () => {
    const view = render(<Harness count={3} />);
    const control = screen.getByRole('button', { name: 'Load more' });
    act(() => control.focus());
    fireEvent.click(control);

    view.rerender(<Harness listKey="b" count={3} isFetching />);
    view.rerender(<Harness listKey="b" count={5} hasMore={false} />);

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(screen.getByRole('link', { name: 'Row 4' })).not.toHaveFocus();
  });

  it('does not move the focus when no new row arrived (AC-2)', async () => {
    const { control } = await loadWith({ count: 3 }, { count: 3, hasMore: false });

    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(control).toHaveFocus();
  });

  it('moves the focus only once: a later render does not pull it back (AC-2)', async () => {
    const { view } = await loadWith({ count: 3 }, { count: 5, hasMore: false });
    await waitFor(() => expect(screen.getByRole('link', { name: 'Row 4' })).toHaveFocus());
    const other = screen.getByRole('button', { name: 'Other control' });

    act(() => other.focus());
    view.rerender(<Harness count={5} hasMore={false} isFetching />);
    view.rerender(<Harness count={5} hasMore={false} />);

    expect(other).toHaveFocus();
  });
});
