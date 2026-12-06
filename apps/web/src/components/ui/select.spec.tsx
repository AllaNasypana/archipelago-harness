import { createRef } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fieldSurface } from './field-surface';
import { Select } from './select';

// The `Select` variant that mutes the text; `fieldSurface` carries an unrelated `placeholder:text-muted-foreground`.
const MUTED_WHEN_EMPTY = 'has-[option[value=""]:checked]:text-muted-foreground';

function renderSelect(props: Partial<React.ComponentProps<'select'>> = {}) {
  return render(
    <Select aria-label="Project" defaultValue="" {...props}>
      <option value="" disabled hidden>
        Select a project
      </option>
      <option value="a">Alpha</option>
      <option value="b">Beta</option>
    </Select>,
  );
}

describe('Select (US-03-01-web AC-1, pattern 10a)', () => {
  it('is a native combobox that forwards props and ref (AC-1)', () => {
    const ref = createRef<HTMLSelectElement>();
    render(
      <Select ref={ref} aria-label="Project" name="projectId">
        <option value="a">Alpha</option>
      </Select>,
    );

    const select = screen.getByRole('combobox', { name: 'Project' });
    expect(select.tagName).toBe('SELECT');
    expect(select).toHaveAttribute('name', 'projectId');
    expect(ref.current).toBe(select);
  });

  it('shows the placeholder option first, as the empty value, selected (AC-1)', () => {
    renderSelect();

    const select = screen.getByRole('combobox', { name: 'Project' });
    expect(select).toHaveValue('');
    const placeholder = screen.getByText('Select a project', { selector: 'option' });
    expect(placeholder).toHaveValue('');
    expect(placeholder).toBeDisabled();
    expect((select as HTMLSelectElement).options[0]).toBe(placeholder);
  });

  it('changes its value to the chosen option (AC-1)', async () => {
    renderSelect();

    await userEvent.setup().selectOptions(screen.getByRole('combobox'), 'b');

    expect(screen.getByRole('combobox')).toHaveValue('b');
  });

  it('never sets aria-invalid itself and styles it with the destructive border (AC-2)', () => {
    renderSelect();

    const select = screen.getByRole('combobox');
    expect(select).not.toHaveAttribute('aria-invalid');
    expect(select).toHaveClass('aria-invalid:border-destructive');
  });

  it('wears the shared field surface, a pointer cursor and room for the chevron (AC-1)', () => {
    renderSelect();

    const surface = fieldSurface.split(/\s+/).filter(Boolean);
    expect(screen.getByRole('combobox')).toHaveClass(
      ...surface,
      'h-10',
      'cursor-pointer',
      'appearance-none',
      'pr-9',
    );
  });

  it('draws a decorative chevron that assistive tech skips (AC-1)', () => {
    const { container } = renderSelect();

    const chevron = container.querySelector('svg');
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).not.toBeNull();
  });

  it('mutes its text while the empty option is selected by default (AC-1)', () => {
    renderSelect();

    expect(screen.getByRole('combobox').className).toContain('text-muted-foreground');
  });

  it('keeps the normal text colour for an "All ..." empty option with plainEmpty (AC-1, C5)', () => {
    render(
      <Select aria-label="Status" defaultValue="" plainEmpty>
        <option value="">All statuses</option>
        <option value="a">Alpha</option>
      </Select>,
    );

    const select = screen.getByRole('combobox', { name: 'Status' });
    expect(select.className).not.toContain(MUTED_WHEN_EMPTY);
    expect(select).toHaveClass('h-10', 'cursor-pointer', 'appearance-none', 'pr-9');
    expect(select).not.toHaveAttribute('plainempty');
  });
});

describe('Select keyboard rule (US-00-21-web)', () => {
  const proto = HTMLSelectElement.prototype as { showPicker?: () => void };
  let showPicker: ReturnType<typeof vi.fn<() => void>>;

  beforeEach(() => {
    showPicker = vi.fn<() => void>();
    proto.showPicker = showPicker;
  });
  afterEach(() => {
    delete proto.showPicker;
  });

  const select = () => screen.getByRole('combobox', { name: 'Project' });

  it.each([
    ['Enter', {}],
    ['Shift+Enter', { shiftKey: true }],
    ['Alt+Enter', { altKey: true }],
  ])('opens the list on %s: prevented, one showPicker call, focus stays (AC-1)', (_n, init) => {
    renderSelect();
    select().focus();

    expect(fireEvent.keyDown(select(), { key: 'Enter', ...init })).toBe(false);
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(select()).toHaveFocus();
  });

  it('prevents Enter where showPicker is missing (AC-1)', () => {
    delete proto.showPicker;
    renderSelect();

    expect(fireEvent.keyDown(select(), { key: 'Enter' })).toBe(false);
  });

  it.each([
    ['ArrowUp', 'ArrowUp'],
    ['ArrowDown', 'ArrowDown'],
    ['Space', ' '],
  ])('does not prevent %s on a closed select (AC-3)', (_n, key) => {
    renderSelect();

    expect(fireEvent.keyDown(select(), { key })).toBe(true);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('still fires onChange when an option is chosen (AC-3)', async () => {
    const onChange = vi.fn();
    renderSelect({ onChange });

    await userEvent.setup().selectOptions(select(), 'b');

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['Ctrl+Enter', { ctrlKey: true }],
    ['Cmd+Enter', { metaKey: true }],
    ['isComposing', { isComposing: true }],
    ['keyCode 229', { keyCode: 229 }],
  ])('leaves %s alone (AC-4)', (_n, init) => {
    renderSelect();

    expect(fireEvent.keyDown(select(), { key: 'Enter', ...init })).toBe(true);
    expect(showPicker).not.toHaveBeenCalled();
  });

  it('calls a caller onKeyDown once, then still opens the list, and bubbles to the parent (AC-4)', () => {
    const onKeyDown = vi.fn();
    const parent = vi.fn();
    render(
      <div onKeyDown={parent}>
        <Select aria-label="Project" onKeyDown={onKeyDown}>
          <option value="a">Alpha</option>
        </Select>
      </div>,
    );
    const el = screen.getByRole('combobox', { name: 'Project' });

    expect(fireEvent.keyDown(el, { key: 'Enter' })).toBe(false);

    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(showPicker).toHaveBeenCalledTimes(1);
    expect(parent).toHaveBeenCalledTimes(1);
  });
});
