import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ContributionNoGoal } from './contribution-no-goal';

const TEXTS = {
  en: {
    title: 'No active goal to add time to',
    text: 'A contribution belongs to an active goal of an active project. Create a goal, or reopen or restore one.',
    action: 'Go to Goals',
  },
  uk: {
    title: 'Немає активної цілі, до якої можна додати час',
    text: 'Внесок належить до активної цілі активного проєкту. Створіть ціль або відкрийте чи відновіть наявну.',
    action: 'Перейти до цілей',
  },
} as const;

describe('ContributionNoGoal (US-04-04-web AC-1)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s title, text and an outline link to the Goals List (AC-1)',
    (locale) => {
      renderWithI18n(<ContributionNoGoal locale={locale} />, locale);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      const link = screen.getByRole('link', { name: TEXTS[locale].action });
      expect(link).toHaveAttribute('href', `/${locale}/goals`);
      expect(link).toHaveClass('border-input');
    },
  );

  it('offers no Add Contribution button (AC-1)', () => {
    renderWithI18n(<ContributionNoGoal locale="en" />);

    expect(screen.getByRole('link', { name: 'Go to Goals' })).toBeVisible();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
