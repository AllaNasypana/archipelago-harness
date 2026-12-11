import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { Select } from '@/components/ui/select';
import { handleFormEnterKeyDown } from './form-enter-keydown';

const onSubmit = vi.fn();
const KINDS = [
  { value: 'one', label: 'One' },
  { value: 'two', label: 'Two' },
];

function TestForm({ children, optIn = true }: { children: ReactNode; optIn?: boolean }) {
  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      onKeyDown={optIn ? handleFormEnterKeyDown : undefined}
    >
      {children}
    </form>
  );
}

function Priority({ checked }: { checked?: string }) {
  return (
    <>
      {['P1', 'P2', 'P3'].map((value) => (
        <label key={value}>
          {value}
          <input type="radio" name="priority" value={value} defaultChecked={checked === value} />
        </label>
      ))}
    </>
  );
}

const nameField = () => screen.getByRole('textbox', { name: 'Name' });
const radios = () => screen.getAllByRole('radio');
const submit = () => screen.getByRole('button', { name: 'Save' });
const focusOn = (element: HTMLElement) =>
  act(() => {
    element.focus();
  });

// (a) text, radio group, text, Submit
function FormA({ checked, optIn }: { checked?: string; optIn?: boolean }) {
  return (
    <TestForm optIn={optIn}>
      <input aria-label="Name" />
      <Priority checked={checked} />
      <input aria-label="Note" />
      <button type="submit">Save</button>
    </TestForm>
  );
}

// (b) ends in a radio group
function FormB() {
  return (
    <TestForm>
      <input aria-label="Name" />
      <Priority />
      <button type="submit">Save</button>
    </TestForm>
  );
}

// (c) ends in a text field, Submit busy
function FormC() {
  return (
    <TestForm>
      <input aria-label="Name" />
      <button type="submit" disabled>
        Saving
      </button>
    </TestForm>
  );
}

// (d) every field kind, no submit button: only requestSubmit() can submit it
function FormD() {
  return (
    <TestForm>
      <input aria-label="Name" />
      <Priority />
      <label>
        Agree
        <input type="checkbox" />
      </label>
      <Select aria-label="Kind" options={KINDS} value="" onValueChange={() => {}} />
      <textarea aria-label="Text" />
    </TestForm>
  );
}

// (e) buttons and a link next to the fields
function FormE() {
  return (
    <TestForm>
      <input aria-label="Name" />
      <label>
        Agree
        <input type="checkbox" />
      </label>
      <input aria-label="Last" />
      <a href="#back">Back</a>
      <button type="button">Plain</button>
      <button>Typeless</button>
    </TestForm>
  );
}

beforeEach(() => {
  onSubmit.mockReset();
});

describe('handleFormEnterKeyDown moves the focus (AC-1)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s in a text field focuses the first radio and submits nothing (AC-1)', async (_n, keys) => {
    const user = userEvent.setup();
    render(<FormA />);
    focusOn(nameField());

    await user.keyboard(keys);

    expect(radios()[0]).toHaveFocus();
    radios().forEach((radio) => expect(radio).not.toBeChecked());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('focuses the checked radio, not the first (AC-1)', async () => {
    const user = userEvent.setup();
    render(<FormA checked="P2" />);
    focusOn(nameField());

    await user.keyboard('{Enter}');

    expect(radios()[1]).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s in a radio leaves the group for the next field (AC-1)', async (_n, keys) => {
    const user = userEvent.setup();
    render(<FormA checked="P2" />);
    focusOn(radios()[1]!);

    await user.keyboard(keys);

    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps the arrow keys for choosing inside the group (AC-1)', async () => {
    const user = userEvent.setup();
    render(<FormA checked="P1" />);
    focusOn(radios()[0]!);

    await user.keyboard('{ArrowDown}');

    expect(radios()[1]).toHaveFocus();
    expect(radios()[1]).toBeChecked();
  });

  it('moves from a checkbox like from any single-line field (AC-1)', async () => {
    const user = userEvent.setup();
    render(<FormE />);
    focusOn(screen.getByRole('checkbox', { name: 'Agree' }));

    await user.keyboard('{Enter}');

    expect(screen.getByRole('textbox', { name: 'Last' })).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('moves the focus once for a held key: a repeated Enter is prevented and stays put (AC-1)', () => {
    render(<FormA />);
    focusOn(nameField());

    const notPrevented = fireEvent.keyDown(nameField(), { key: 'Enter', repeat: true });

    expect(notPrevented).toBe(false);
    expect(nameField()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('handleFormEnterKeyDown at the last field (AC-2)', () => {
  it('moves from the last text field to Submit without submitting (AC-2)', async () => {
    const user = userEvent.setup();
    render(<FormA />);
    focusOn(screen.getByRole('textbox', { name: 'Note' }));

    await user.keyboard('{Enter}');

    expect(submit()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
    ['Alt+Enter', '{Alt>}{Enter}{/Alt}'],
  ])('%s in a last radio group focuses Submit (AC-2)', async (_n, keys) => {
    const user = userEvent.setup();
    render(<FormB />);
    focusOn(radios()[0]!);

    await user.keyboard(keys);

    expect(submit()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('submits on Enter pressed on the Submit button (AC-2)', async () => {
    const user = userEvent.setup();
    render(<FormB />);
    focusOn(submit());

    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus and sends nothing while Submit is busy (AC-2)', async () => {
    const user = userEvent.setup();
    render(<FormC />);
    focusOn(nameField());

    await user.keyboard('{Enter}');

    expect(nameField()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('handleFormEnterKeyDown in a textarea (AC-3)', () => {
  it.each([
    ['Enter', '{Enter}'],
    ['Shift+Enter', '{Shift>}{Enter}{/Shift}'],
  ])('%s adds a line and does not move the focus (AC-3)', async (_n, keys) => {
    const user = userEvent.setup();
    render(<FormD />);
    const text = screen.getByRole('textbox', { name: 'Text' });
    focusOn(text);

    await user.keyboard(`a${keys}b`);

    expect(text).toHaveValue('a\nb');
    expect(text).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['Enter', {}],
    ['Shift+Enter', { shiftKey: true }],
    ['Alt+Enter', { altKey: true }],
  ])('does not prevent the keydown of %s in a textarea (AC-3)', (_n, init) => {
    render(<FormD />);
    const text = screen.getByRole('textbox', { name: 'Text' });
    focusOn(text);

    expect(fireEvent.keyDown(text, { key: 'Enter', ...init })).toBe(true);
    expect(text).toHaveFocus();
  });
});

describe('handleFormEnterKeyDown with Ctrl or Cmd (AC-4)', () => {
  const fields: [string, () => HTMLElement][] = [
    ['a text field', nameField],
    ['a radio', () => radios()[0]!],
    ['a checkbox', () => screen.getByRole('checkbox', { name: 'Agree' })],
    [
      'a Select trigger',
      () => {
        const trigger = screen.getByRole('combobox', { name: 'Kind' });
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        return trigger;
      },
    ],
    ['a textarea', () => screen.getByRole('textbox', { name: 'Text' })],
  ];
  const chords: [string, string][] = [
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
  ];
  const cases = fields.flatMap(([field, get]) =>
    chords.map(([chord, keys]) => [`${chord} in ${field}`, get, keys] as const),
  );

  it.each(cases)('%s submits once (AC-4)', async (_name, get, keys) => {
    const user = userEvent.setup();
    render(<FormD />);
    focusOn(get());

    await user.keyboard(keys);

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits through requestSubmit(), so a form with a busy Submit is still reached (AC-4)', async () => {
    const user = userEvent.setup();
    render(<FormC />);
    focusOn(nameField());

    await user.keyboard('{Control>}{Enter}{/Control}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('prevents the keydown of Ctrl+Enter in a textarea so no line is added (AC-4)', () => {
    render(<FormD />);
    const text = screen.getByRole('textbox', { name: 'Text' });
    focusOn(text);

    expect(fireEvent.keyDown(text, { key: 'Enter', ctrlKey: true })).toBe(false);
  });

  it('ignores a repeated Enter on Submit and lets a fresh one through (AC-4)', () => {
    render(<FormB />);

    expect(fireEvent.keyDown(submit(), { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(submit(), { key: 'Enter' })).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('treats a button with no type as a submit button for a repeated Enter (AC-4)', () => {
    render(<FormE />);
    const typeless = screen.getByRole('button', { name: 'Typeless' });

    expect(fireEvent.keyDown(typeless, { key: 'Enter', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(typeless, { key: 'Enter' })).toBe(true);
  });

  it.each([
    ['a repeated Enter on a button of type button', 'Plain', { repeat: true }],
    ['Enter on a button of type button', 'Plain', {}],
    ['Ctrl+Enter on a button of type button', 'Plain', { ctrlKey: true }],
    ['Enter on a link', 'Back', {}],
    ['Ctrl+Enter on a link', 'Back', { ctrlKey: true }],
    ['Cmd+Enter on a link', 'Back', { metaKey: true }],
  ])('leaves %s alone (AC-4)', (_n, label, init) => {
    render(<FormE />);
    const target = screen.getByRole(label === 'Back' ? 'link' : 'button', { name: label });
    focusOn(target);

    expect(fireEvent.keyDown(target, { key: 'Enter', ...init })).toBe(true);
    expect(target).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('leaves a plain Enter on a Select trigger to the Select: its list opens, the focus is not moved on (AC-4)', async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(<FormD />);
    const trigger = screen.getByRole('combobox', { name: 'Kind' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    focusOn(trigger);

    await user.keyboard('{Enter}');

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Text', hidden: true })).not.toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('leaves Enter alone while an input method composes (%s) (AC-4)', (_n, init) => {
    render(<FormA />);
    focusOn(nameField());

    expect(fireEvent.keyDown(nameField(), { key: 'Enter', ...init })).toBe(true);
    expect(nameField()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('does not submit on Ctrl+Enter while composing (%s) (AC-4)', (_n, init) => {
    render(<FormD />);

    fireEvent.keyDown(nameField(), { key: 'Enter', ctrlKey: true, ...init });

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('ignores keys other than Enter (AC-4)', async () => {
    const user = userEvent.setup();
    render(<FormA />);
    focusOn(nameField());

    await user.keyboard('a');

    expect(nameField()).toHaveFocus();
    expect(nameField()).toHaveValue('a');
  });
});

describe('a form that does not opt in (AC-5)', () => {
  it('still submits on Enter in a field and moves no focus (AC-5)', async () => {
    const user = userEvent.setup();
    render(<FormA optIn={false} />);
    focusOn(nameField());

    await user.keyboard('{Enter}');

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(nameField()).toHaveFocus();
  });
});

describe('a Select inside an opted-in form (D-03-40, AC-4)', () => {
  function renderSelectForm() {
    render(
      <TestForm>
        <Select aria-label="Kind" options={KINDS} value="" onValueChange={() => {}} />
        <button type="submit">Save</button>
      </TestForm>,
    );
    const trigger = screen.getByRole('combobox', { name: 'Kind' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    focusOn(trigger);
    return trigger;
  }

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
  ])('%s submits the form and opens no list (AC-4)', (_n, init) => {
    const trigger = renderSelectForm();

    fireEvent.keyDown(trigger, { key: 'Enter', ...init });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('plain Enter opens the list and does not submit (AC-4)', async () => {
    const trigger = renderSelectForm();

    fireEvent.keyDown(trigger, { key: 'Enter' });

    expect(await screen.findByRole('listbox')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('handleFormEnterKeyDown on a DatePicker trigger (AC-4, FR-051)', () => {
  // A raw trigger: this spec tests the form rule, not the DatePicker component.
  function FormDate() {
    return (
      <TestForm>
        <input aria-label="Name" />
        <button type="button" data-date-picker-trigger>
          Select a date
        </button>
        <button type="submit">Save</button>
      </TestForm>
    );
  }
  const trigger = () => screen.getByRole('button', { name: 'Select a date' });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
  ])('%s on the trigger submits once and is prevented (AC-4)', (_n, init) => {
    render(<FormDate />);
    focusOn(trigger());

    expect(fireEvent.keyDown(trigger(), { key: 'Enter', ...init })).toBe(false);
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Enter', {}],
    ['Shift+Enter', { shiftKey: true }],
    ['a held Enter', { repeat: true }],
  ])('%s on the trigger neither submits nor moves the focus on (AC-4)', (_n, init) => {
    render(<FormDate />);
    focusOn(trigger());

    fireEvent.keyDown(trigger(), { key: 'Enter', ...init });

    expect(onSubmit).not.toHaveBeenCalled();
    expect(trigger()).toHaveFocus();
  });

  it('moves from the field before the trigger to the trigger (AC-4)', async () => {
    const user = userEvent.setup();
    render(<FormDate />);
    focusOn(screen.getByRole('textbox', { name: 'Name' }));

    await user.keyboard('{Enter}');

    expect(trigger()).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
