import { render, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { CreateProjectFormInput } from '../types';
import { ProjectFields } from './project-fields';

type Props = {
  fieldErrors?: { name?: string; priority?: string; description?: string };
  descriptionLength?: number;
  isDescriptionOverLimit?: boolean;
};

function Harness({
  fieldErrors = {},
  descriptionLength = 0,
  isDescriptionOverLimit = false,
}: Props) {
  const { register } = useForm<CreateProjectFormInput>();
  return (
    <ProjectFields
      register={register}
      fieldErrors={fieldErrors}
      descriptionLength={descriptionLength}
      isDescriptionOverLimit={isDescriptionOverLimit}
    />
  );
}

function renderFields(props: Props = {}, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const nameInput = () => screen.getByRole('textbox', { name: /^Project name/ });
const description = () => screen.getByRole('textbox', { name: /^Description \(optional\)/ });

describe('ProjectFields', () => {
  it('renders a required Name, the Priority group and an optional Description, all empty (AC-1)', () => {
    renderFields();

    expect(nameInput()).toBeRequired();
    expect(nameInput()).toHaveValue('');
    expect(nameInput()).toHaveAttribute('placeholder', 'e.g. Build a portfolio');
    expect(screen.getByRole('group', { name: /^Priority/ })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(description().tagName).toBe('TEXTAREA');
    expect(description()).toHaveValue('');
    expect(description()).not.toBeRequired();
    expect(description()).toHaveAttribute('placeholder', 'What is this project about?');
  });

  it('renders the Ukrainian labels (AC-1)', () => {
    renderFields({}, 'uk');

    expect(screen.getByRole('textbox', { name: /^Назва проєкту/ })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: /^Пріоритет/ })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Опис \(необов'язково\)/ })).toBeInTheDocument();
  });

  it('shows the counter "n / 1000" and links it to the Description (AC-1)', () => {
    renderFields({ descriptionLength: 12 });

    const counter = screen.getByText('12 / 1000');
    expect(counter.id).not.toBe('');
    expect(description().getAttribute('aria-describedby')?.split(' ')).toContain(counter.id);
  });

  it('keeps the counter out of a live region (AC-1)', () => {
    renderFields({ descriptionLength: 12 });

    const counter = screen.getByText('12 / 1000');
    expect(counter.closest('[aria-live], [role="status"], [role="alert"]')).toBeNull();
  });

  it('writes the counter without number grouping (AC-1)', () => {
    renderFields({ descriptionLength: 1001, isDescriptionOverLimit: true });

    expect(screen.getByText('1001 / 1000')).toBeInTheDocument();
  });

  it('right-aligns the counter with tabular numerals (AC-1, H2)', () => {
    renderFields({ descriptionLength: 5 });

    expect(screen.getByText('5 / 1000')).toHaveClass('numeric', 'text-right', 'text-xs');
  });

  it('draws the counter muted while the Description is within its limit (AC-1)', () => {
    renderFields({ descriptionLength: 1000, isDescriptionOverLimit: false });

    const counter = screen.getByText('1000 / 1000');
    expect(counter).toHaveClass('text-muted-foreground');
    expect(counter).not.toHaveClass('text-destructive');
  });

  it('draws the counter destructive only when over the limit (AC-2)', () => {
    renderFields({ descriptionLength: 1001, isDescriptionOverLimit: true });

    const counter = screen.getByText('1001 / 1000');
    expect(counter).toHaveClass('text-destructive');
    expect(counter).not.toHaveClass('text-muted-foreground');
  });

  it('shows each field error as text under its field and marks the control invalid (AC-2)', () => {
    renderFields({
      fieldErrors: {
        name: 'This value is too short.',
        priority: 'Choose a priority.',
        description: 'This value is too long.',
      },
    });

    expect(nameInput()).toHaveAttribute('aria-invalid', 'true');
    expect(nameInput()).toHaveAccessibleDescription('This value is too short.');
    expect(description()).toHaveAttribute('aria-invalid', 'true');
    expect(description().getAttribute('aria-describedby')?.split(' ')).toHaveLength(2);
    expect(screen.getByText('This value is too long.')).toBeInTheDocument();
    expect(screen.getByText('Choose a priority.')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')[0]).toHaveAttribute('aria-invalid', 'true');
  });
});
