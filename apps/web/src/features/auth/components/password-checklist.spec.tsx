import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PasswordChecklist } from './password-checklist';

const allMet = { length: true, uppercase: true, lowercase: true, digit: true, special: true };
const noneMet = { length: false, uppercase: false, lowercase: false, digit: false, special: false };
const rules = [
  ['length', '8–128 characters'],
  ['uppercase', 'An uppercase letter'],
  ['lowercase', 'A lowercase letter'],
  ['digit', 'A digit (0–9)'],
  ['special', 'A special character, such as ! # ? or a space'],
] as const;

const items = () => within(screen.getByRole('list')).getAllByRole('listitem');

describe('PasswordChecklist (AC-1, AC-2)', () => {
  it('is a list with the id and the label, and the five rules in order (AC-1)', () => {
    renderWithI18n(<PasswordChecklist id="rules" checks={noneMet} />);

    const list = screen.getByRole('list', { name: 'Password requirements' });
    expect(list).toHaveAttribute('id', 'rules');
    expect(items().map((item) => item.textContent)).toEqual(
      rules.map(([, text]) => expect.stringContaining(text)),
    );
  });

  it.each(rules)('shows %s met with the check icon and sr text "met" (AC-2)', (key, text) => {
    renderWithI18n(<PasswordChecklist id="rules" checks={{ ...noneMet, [key]: true }} />);

    const item = items().find((li) => li.textContent?.includes(text)) as HTMLElement;
    expect(within(item).getByText('met')).toHaveClass('sr-only');
    expect(within(item).queryByText('not met')).toBeNull();
    expect(item.querySelector('svg.lucide-check')).toHaveAttribute('aria-hidden', 'true');
    expect(item.querySelector('svg.lucide-circle')).toBeNull();
    expect(item.querySelector('svg')).toHaveClass('text-success');
    expect(item).toHaveClass('text-foreground');
    expect(
      items()
        .filter((li) => li !== item)
        .every((li) => within(li).queryByText('not met')),
    ).toBe(true);
  });

  it.each(rules)(
    'shows %s not met with the circle icon and sr text "not met" (AC-2)',
    (key, text) => {
      renderWithI18n(<PasswordChecklist id="rules" checks={{ ...allMet, [key]: false }} />);

      const item = items().find((li) => li.textContent?.includes(text)) as HTMLElement;
      expect(within(item).getByText('not met')).toHaveClass('sr-only');
      expect(within(item).queryByText('met')).toBeNull();
      expect(item.querySelector('svg.lucide-circle')).toHaveAttribute('aria-hidden', 'true');
      expect(item.querySelector('svg.lucide-check')).toBeNull();
      expect(item.querySelector('svg')).toHaveClass('text-muted-foreground');
      expect(item).toHaveClass('text-muted-foreground');
    },
  );

  it('is not a live region and never an error (AC-2)', () => {
    const { container } = renderWithI18n(<PasswordChecklist id="rules" checks={noneMet} />);

    expect(container.querySelector('[aria-live]')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('list')).not.toHaveAttribute('aria-invalid');
  });

  it('renders the Ukrainian rules and states (AC-1)', () => {
    renderWithI18n(<PasswordChecklist id="rules" checks={{ ...noneMet, digit: true }} />, 'uk');

    expect(screen.getByRole('list', { name: 'Вимоги до пароля' })).toBeInTheDocument();
    expect(screen.getByText('8–128 символів')).toBeInTheDocument();
    expect(screen.getAllByText('виконано')).toHaveLength(1);
    expect(screen.getAllByText('не виконано')).toHaveLength(4);
  });
});
