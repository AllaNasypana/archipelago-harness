import { render, screen } from '@testing-library/react';
import Link from 'next/link';
import { renderWithI18n } from '@/test/render-with-i18n';
import { Field } from './index';
import { fieldLabelId } from '@/components/ui/field-label-id';
import { Input } from '@/components/ui/input';
import { PasswordInput } from '@/components/ui/password-input';

function describedByIds(control: HTMLElement) {
  return (control.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean);
}

describe('Field', () => {
  it('renders the error under the control and marks it invalid (AC-3)', () => {
    render(
      <Field label="Email" error="Enter a valid email">
        {(c) => <Input {...c} />}
      </Field>,
    );

    const control = screen.getByLabelText('Email');
    const message = screen.getByText('Enter a valid email');
    expect(message.tagName).toBe('P');
    expect(message).toHaveAttribute('id');
    expect(control).toHaveAttribute('aria-invalid', 'true');
    expect(describedByIds(control)).toContain(message.id);
  });

  it('lists hint and error ids together (AC-3)', () => {
    render(
      <Field label="Email" hint="We never share it" error="Required">
        {(c) => <Input {...c} />}
      </Field>,
    );

    const control = screen.getByLabelText('Email');
    expect(describedByIds(control)).toEqual(
      expect.arrayContaining([
        screen.getByText('We never share it').id,
        screen.getByText('Required').id,
      ]),
    );
  });

  it('error text is not orange and not a live region (AC-3)', () => {
    render(
      <Field label="Email" error="Required">
        {(c) => <Input {...c} />}
      </Field>,
    );

    const message = screen.getByText('Required');
    expect(message).toHaveClass('text-destructive');
    expect(message.className).not.toMatch(/primary/);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('without error: no aria-invalid and describedby is only the hint (AC-3)', () => {
    render(
      <Field label="Email" hint="A hint">
        {(c) => <Input {...c} />}
      </Field>,
    );

    const control = screen.getByLabelText('Email');
    expect(control).not.toHaveAttribute('aria-invalid');
    expect(describedByIds(control)).toEqual([screen.getByText('A hint').id]);
  });

  it('without hint and error: no aria-describedby (AC-3)', () => {
    render(<Field label="Email">{(c) => <Input {...c} />}</Field>);

    expect(screen.getByLabelText('Email')).not.toHaveAttribute('aria-describedby');
  });

  it('binds the label to an Input (AC-6)', () => {
    render(<Field label="Email">{(c) => <Input {...c} />}</Field>);

    const control = screen.getByLabelText('Email');
    expect(control.tagName).toBe('INPUT');
    expect(screen.getByText('Email').closest('label')).toHaveAttribute('for', control.id);
  });

  it('binds the label to a PasswordInput (AC-6)', () => {
    renderWithI18n(<Field label="Password">{(c) => <PasswordInput {...c} />}</Field>);

    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password');
  });

  it('required sets the attribute and an aria-hidden asterisk (AC-6)', () => {
    render(
      <Field label="Email" required>
        {(c) => <Input {...c} />}
      </Field>,
    );

    expect(screen.getByLabelText(/Email/)).toBeRequired();
    const star = screen.getByText('*');
    expect(star).toHaveAttribute('aria-hidden', 'true');
    expect(star).toHaveClass('text-primary');
  });

  it('not required: no asterisk and no required attribute (AC-6)', () => {
    render(<Field label="Email">{(c) => <Input {...c} />}</Field>);

    expect(screen.getByLabelText('Email')).not.toBeRequired();
    expect(screen.queryByText('*')).toBeNull();
  });

  it('two fields get different ids (AC-6)', () => {
    render(
      <>
        <Field label="First">{(c) => <Input {...c} />}</Field>
        <Field label="Second">{(c) => <Input {...c} />}</Field>
      </>,
    );

    expect(screen.getByLabelText('First').id).not.toBe(screen.getByLabelText('Second').id);
  });

  it('renders a ReactNode error, such as a link, inside the described-by paragraph (US-01-03-web AC-3)', () => {
    render(
      <Field
        label="Email"
        error={
          <>
            Taken. <Link href="/en/login">Sign in</Link>
          </>
        }
      >
        {(c) => <Input {...c} />}
      </Field>,
    );

    const control = screen.getByLabelText('Email');
    const link = screen.getByRole('link', { name: 'Sign in' });
    const message = link.closest('p') as HTMLElement;
    expect(message.tagName).toBe('P');
    expect(message).toHaveClass('text-destructive');
    expect(describedByIds(control)).toContain(message.id);
    expect(control).toHaveAccessibleDescription('Taken. Sign in');
  });

  it('appends describedBy after the hint and error ids (US-01-03-web AC-1, AC-2)', () => {
    render(
      <Field label="Password" hint="A hint" error="Required" describedBy="checklist-id">
        {(c) => <Input {...c} />}
      </Field>,
    );

    expect(describedByIds(screen.getByLabelText('Password'))).toEqual([
      screen.getByText('A hint').id,
      screen.getByText('Required').id,
      'checklist-id',
    ]);
  });

  it('describedBy alone is the whole aria-describedby and sets no aria-invalid (US-01-03-web AC-1)', () => {
    render(
      <Field label="Password" describedBy="checklist-id">
        {(c) => <Input {...c} />}
      </Field>,
    );

    const control = screen.getByLabelText('Password');
    expect(control).toHaveAttribute('aria-describedby', 'checklist-id');
    expect(control).not.toHaveAttribute('aria-invalid');
  });
});

describe('Field label id (US-00-25-web AC-1, F9)', () => {
  it('gives the Label the id fieldLabelId(control id), so a control can name itself by label and content', () => {
    let controlId = '';
    render(
      <Field label="Deadline">
        {(c) => {
          controlId = c.id;
          return <Input {...c} />;
        }}
      </Field>,
    );

    expect(screen.getByText('Deadline')).toHaveAttribute('id', fieldLabelId(controlId));
  });
});
