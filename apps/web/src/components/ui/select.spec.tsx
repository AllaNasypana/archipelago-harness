import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { fieldSurface } from './field-surface';
import { Select } from './select';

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
});
