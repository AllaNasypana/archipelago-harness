import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity, useLayoutEffect } from 'react';
import { useRemountFocus } from './use-remount-focus';

type HarnessProps = {
  version: number;
  isStale?: boolean;
  mode?: 'visible' | 'hidden';
  stealFocus?: boolean;
};

/** A child's layout effect runs before the hook's host: it takes the focus after a remount. */
function Thief({ version }: { version: number }) {
  useLayoutEffect(() => {
    if (version > 1) document.getElementById('back')?.focus();
  }, [version]);
  return null;
}

function Harness({ version, isStale = false, mode = 'visible', stealFocus = false }: HarnessProps) {
  const { ref, onFocus, onBlur } = useRemountFocus(version, isStale);
  return (
    <Activity mode={mode}>
      <a id="back" href="#back">
        Back
      </a>
      {stealFocus ? <Thief version={version} /> : null}
      <div ref={ref} onFocus={onFocus} onBlur={onBlur}>
        <form key={version}>
          <input name="name" aria-label="Name" />
          <textarea name="description" aria-label="Description" />
          <input
            type="radio"
            name="priority"
            value="P1"
            aria-label="P1"
            defaultChecked={version > 1}
          />
          <input
            type="radio"
            name="priority"
            value="P2"
            aria-label="P2"
            defaultChecked={version <= 1}
          />
          <button type="button" data-date-picker-trigger="">
            Deadline
          </button>
          <div className="form-actions">
            <a href="#cancel">Cancel</a>
            <button type="submit">Save</button>
          </div>
        </form>
      </div>
    </Activity>
  );
}

let hasFocus: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(true);
});
afterEach(() => {
  hasFocus.mockRestore();
});

const flush = () => act(async () => {});

describe('useRemountFocus (AC-3)', () => {
  it.each([
    ['Name', () => screen.getByRole('textbox', { name: 'Name' })],
    ['Description', () => screen.getByRole('textbox', { name: 'Description' })],
    ['the Deadline trigger', () => screen.getByRole('button', { name: 'Deadline' })],
    ['Cancel', () => screen.getByRole('link', { name: 'Cancel' })],
    ['Save', () => screen.getByRole('button', { name: 'Save' })],
  ])('puts the focus back on %s of the remounted form (AC-3)', async (_name, control) => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    const before = control();
    await user.click(before);
    expect(before).toHaveFocus();

    view.rerender(<Harness version={2} />);
    await flush();

    expect(control()).not.toBe(before);
    expect(control()).toHaveFocus();
  });

  it('puts the focus on the checked radio of the group after the remount (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    await user.click(screen.getByRole('radio', { name: 'P2' }));

    view.rerender(<Harness version={2} />);
    await flush();

    expect(screen.getByRole('radio', { name: 'P1' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'P1' })).toHaveFocus();
  });

  it('leaves the focus alone when it was outside the form (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    await user.click(screen.getByRole('link', { name: 'Back' }));

    view.rerender(<Harness version={2} />);
    await flush();

    expect(screen.getByRole('link', { name: 'Back' })).toHaveFocus();
  });

  it('forgets the field when the user moved the focus out of the form (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    await user.click(screen.getByRole('textbox', { name: 'Name' }));
    await user.click(screen.getByRole('link', { name: 'Back' }));
    await flush();

    view.rerender(<Harness version={2} />);
    await flush();

    expect(screen.getByRole('link', { name: 'Back' })).toHaveFocus();
  });

  it('leaves the page alone when the user moved the focus to the body (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    await user.click(name);

    act(() => name.blur());
    await flush();
    view.rerender(<Harness version={2} />);
    await flush();

    expect(document.body).toHaveFocus();
  });

  it('keeps the field when the focus left only because the window lost it (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    await user.click(name);
    hasFocus.mockReturnValue(false);

    act(() => name.blur());
    await flush();
    hasFocus.mockReturnValue(true);
    view.rerender(<Harness version={2} />);
    await flush();

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus();
  });

  it('focuses nothing on the first mount (AC-3)', () => {
    render(<Harness version={1} />);

    expect(document.body).toHaveFocus();
  });

  it('focuses nothing when Activity shows the same version again (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    const name = screen.getByRole('textbox', { name: 'Name' });
    await user.click(name);
    hasFocus.mockReturnValue(false);
    view.rerender(<Harness version={1} mode="hidden" />);
    act(() => name.blur());
    await flush();
    expect(document.body).toHaveFocus();

    view.rerender(<Harness version={1} mode="visible" />);
    await flush();

    expect(document.body).toHaveFocus();
  });

  it('does not restore while the page is stale: that path focuses Name itself (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} />);
    await user.click(screen.getByRole('link', { name: 'Cancel' }));

    view.rerender(<Harness version={2} isStale />);
    await flush();

    expect(document.body).toHaveFocus();
  });

  it('does not take the focus from a control that has it elsewhere after the remount (AC-3)', async () => {
    const user = userEvent.setup();
    const view = render(<Harness version={1} stealFocus />);
    await user.click(screen.getByRole('textbox', { name: 'Name' }));

    view.rerender(<Harness version={2} stealFocus />);
    await flush();

    expect(screen.getByRole('link', { name: 'Back' })).toHaveFocus();
  });
});
