import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { GoalProjectText } from './goal-project-text';

describe('GoalProjectText', () => {
  it.each([
    ['en', 'Project', "A goal's project can't be changed."],
    ['uk', 'Проєкт', 'Проєкт цілі змінити не можна.'],
  ] as const)(
    'shows the Project name as text in a group named %s "Project", described by its hint (AC-1)',
    (locale, label, hint) => {
      renderWithI18n(<GoalProjectText name="Health Plan" />, locale);

      const group = screen.getByRole('group', { name: label });
      expect(group).toHaveTextContent('Health Plan');
      expect(group).toHaveAccessibleDescription(hint);
      expect(screen.getByText(hint)).toBeVisible();
    },
  );

  it('is not a form control and has no input, select or link (AC-1)', () => {
    const { container } = renderWithI18n(<GoalProjectText name="Health Plan" />);

    expect(container.querySelector('input, select, textarea, a, button')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('wraps a long unbroken name instead of overflowing, and keeps a full-height box (AC-1, NFR-006)', () => {
    renderWithI18n(<GoalProjectText name={'W'.repeat(120)} />);

    const name = screen.getByText('W'.repeat(120));
    expect(name.closest('.wrap-anywhere')).not.toBeNull();
    expect(name.closest('[class*="min-h-10"]')).not.toBeNull();
  });
});
