import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import type { CreateProjectFormInput } from '../types';
import { PriorityField } from './priority-field';

function Harness({ error }: { error?: string }) {
  const { register } = useForm<CreateProjectFormInput>();
  return <PriorityField legend="Priority" error={error} registration={register('priority')} />;
}

function renderField(props: { error?: string } = {}, locale: Locale = 'en') {
  return render(
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <Harness {...props} />
    </I18nProvider>,
  );
}

const radios = () => screen.getAllByRole('radio');

describe('PriorityField', () => {
  it('is a group named by its legend with the required asterisk hidden from assistive tech (AC-1)', () => {
    renderField();

    const group = screen.getByRole('group', { name: /^Priority/ });
    expect(group.tagName).toBe('FIELDSET');
    const asterisk = within(group).getByText('*');
    expect(asterisk).toHaveAttribute('aria-hidden', 'true');
  });

  it('offers P1, P2 and P3 as native radios of one group, none selected (AC-1)', () => {
    renderField();

    expect(radios()).toHaveLength(3);
    for (const radio of radios()) {
      expect(radio).toHaveAttribute('type', 'radio');
      expect(radio).toHaveAttribute('name', 'priority');
      expect(radio).not.toBeChecked();
    }
    expect(radios().map((radio) => (radio as HTMLInputElement).value)).toEqual(['P1', 'P2', 'P3']);
  });

  it.each([
    ['en', ['P1 High focus', 'P2 Medium focus', 'P3 Lower focus']],
    ['uk', ['P1 Високий фокус', 'P2 Середній фокус', 'P3 Нижчий фокус']],
  ] as const)('names each radio by its card label and %s hint (AC-1)', (locale, names) => {
    renderField({}, locale);

    names.forEach((name) => {
      expect(screen.getByRole('radio', { name })).toBeInTheDocument();
    });
  });

  it('selects one radio at a time on click (AC-1)', async () => {
    const user = userEvent.setup();
    renderField();

    await user.click(screen.getByRole('radio', { name: /^P2/ }));
    expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();

    await user.click(screen.getByRole('radio', { name: /^P3/ }));
    expect(screen.getByRole('radio', { name: /^P3/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /^P2/ })).not.toBeChecked();
  });

  it('moves the selection with the arrow keys inside the group (AC-1)', async () => {
    const user = userEvent.setup();
    renderField();
    await user.click(screen.getByRole('radio', { name: /^P1/ }));

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();

    await user.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: /^P3/ })).toBeChecked();

    await user.keyboard('{ArrowUp}');
    expect(screen.getByRole('radio', { name: /^P2/ })).toBeChecked();
  });

  it('rings the card with 2px --ring and a 1px offset on keyboard focus, not via focus-ring (AC-1b)', () => {
    renderField();

    for (const radio of radios()) {
      const label = radio.closest('label');
      expect(label).toHaveClass(
        'has-focus-visible:ring-2',
        'has-focus-visible:ring-ring',
        'has-focus-visible:ring-offset-1',
      );
      expect(label).not.toHaveClass('has-focus-visible:ring-offset-2');
      expect(label).not.toHaveClass('focus-ring');
    }
  });

  it('shows no error and marks nothing invalid by default (AC-1)', () => {
    renderField();

    for (const radio of radios()) expect(radio).not.toHaveAttribute('aria-invalid');
    expect(screen.queryByText('Choose a priority.')).not.toBeInTheDocument();
  });

  it('shows the error as text under the group and links every radio to it (AC-2)', () => {
    renderField({ error: 'Choose a priority.' });

    const text = screen.getByText('Choose a priority.');
    expect(text.id).not.toBe('');
    for (const radio of radios()) {
      expect(radio).toHaveAttribute('aria-invalid', 'true');
      expect(radio.getAttribute('aria-describedby')?.split(' ')).toContain(text.id);
    }
  });
});
