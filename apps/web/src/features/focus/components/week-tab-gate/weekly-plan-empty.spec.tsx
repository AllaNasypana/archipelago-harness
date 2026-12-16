import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WeeklyPlanEmpty } from './weekly-plan-empty';

const EMPTY = {
  en: {
    title: 'No weekly plan yet',
    text: 'Choose 1–5 goals for this week and decide how much of your attention each one gets.',
    create: 'Create Weekly Plan',
  },
  uk: {
    title: 'Тижневого плану ще немає',
    text: 'Оберіть 1–5 цілей на цей тиждень і визначте, скільки уваги отримає кожна.',
    create: 'Створити тижневий план',
  },
} as const;
const NO_PLAN = {
  en: {
    title: 'No confirmed plan',
    text: 'No weekly plan was confirmed for this week. A plan cannot be added to a past week.',
  },
  uk: {
    title: 'Немає підтвердженого плану',
    text: 'Для цього тижня тижневий план не підтверджено. До минулого тижня план додати не можна.',
  },
} as const;

describe('WeeklyPlanEmpty (US-06-03-web AC-4)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the Empty state with an enabled Create button in %s (AC-4)',
    (locale) => {
      renderWithI18n(<WeeklyPlanEmpty canPlan locale={locale} />, locale);

      expect(screen.getByText(EMPTY[locale].title)).toBeVisible();
      expect(screen.getByText(EMPTY[locale].text)).toBeVisible();
      const create = screen.getByRole('button', { name: EMPTY[locale].create });
      expect(create).toHaveAttribute('type', 'button');
      expect(create).toBeEnabled();
      expect(create).toHaveClass('bg-primary');
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows "No confirmed plan" without any action in %s (AC-4)',
    (locale) => {
      renderWithI18n(<WeeklyPlanEmpty canPlan={false} locale={locale} />, locale);

      expect(screen.getByText(NO_PLAN[locale].title)).toBeVisible();
      expect(screen.getByText(NO_PLAN[locale].text)).toBeVisible();
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByText(EMPTY[locale].title)).toBeNull();
    },
  );
});
