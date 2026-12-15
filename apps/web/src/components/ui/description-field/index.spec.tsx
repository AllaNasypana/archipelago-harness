import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { DescriptionField } from './index';

type Props = {
  error?: string;
  length?: number;
  isOverLimit?: boolean;
  max?: number;
  readOnly?: boolean;
  text?: string;
};

function Harness({ error, length = 0, isOverLimit = false, max, readOnly, text = '' }: Props) {
  const { register } = useForm<{ description: string }>({ defaultValues: { description: text } });
  return (
    <DescriptionField
      label="Description (optional)"
      placeholder="Write here"
      registration={register('description')}
      error={error}
      length={length}
      isOverLimit={isOverLimit}
      max={max}
      readOnly={readOnly}
    />
  );
}

function renderField(props: Props = {}, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const textarea = () => screen.getByRole('textbox', { name: /^Description \(optional\)/ });

describe('DescriptionField (R2)', () => {
  it('is an optional textarea with the label and the placeholder it was given (AC-1)', () => {
    renderField();

    expect(textarea().tagName).toBe('TEXTAREA');
    expect(textarea()).not.toBeRequired();
    expect(textarea()).toHaveAttribute('placeholder', 'Write here');
  });

  it.each(['en', 'uk'] as const)(
    'renders the %s counter from fields.descriptionCounter and points the textarea to it (AC-1)',
    (locale) => {
      renderField({ length: 12 }, locale);

      const counter = screen.getByText('12 / 1000');
      expect(counter.id).not.toBe('');
      expect(textarea().getAttribute('aria-describedby')?.split(' ')).toContain(counter.id);
      expect(counter).not.toHaveClass('text-destructive');
    },
  );

  it('colours the counter destructive when over the limit (AC-2)', () => {
    renderField({ length: 1001, isOverLimit: true });

    expect(screen.getByText('1001 / 1000')).toHaveClass('text-destructive');
  });

  it('shows the error as text under the field and marks the textarea invalid (AC-2)', () => {
    renderField({ error: 'This value is too long.' });

    expect(screen.getByText('This value is too long.')).toBeInTheDocument();
    expect(textarea()).toHaveAttribute('aria-invalid', 'true');
  });

  it('marks nothing invalid without an error (AC-1)', () => {
    renderField();

    expect(textarea()).not.toHaveAttribute('aria-invalid');
  });
});

describe('DescriptionField max (US-04-04-web AC-1)', () => {
  it.each(['en', 'uk'] as const)('counts against the given max in %s (AC-1)', (locale) => {
    renderField({ length: 7, max: 500 }, locale);

    expect(screen.getByText('7 / 500')).toBeInTheDocument();
    expect(screen.queryByText('7 / 1000')).toBeNull();
  });
});

describe('DescriptionField readOnly (US-05-03-web AC-3)', () => {
  it('is editable by default', async () => {
    renderField({ text: 'kept' });

    expect(textarea()).not.toHaveAttribute('readonly');
    await userEvent.type(textarea(), '!');

    expect(textarea()).toHaveValue('kept!');
  });

  it('keeps its text, takes focus and cannot be edited when readOnly', async () => {
    renderField({ text: 'kept', readOnly: true });

    expect(textarea()).toHaveAttribute('readonly');
    expect(textarea()).toBeEnabled();
    expect(textarea()).toHaveValue('kept');
    await userEvent.click(textarea());
    await userEvent.keyboard('more');

    expect(textarea()).toHaveFocus();
    expect(textarea()).toHaveValue('kept');
  });
});
