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

describe('WeeklyPlanEmpty (US-06-03-web AC-4, US-06-02-web AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'shows "No confirmed plan" without any action in %s (AC-4)',
    (locale) => {
      renderWithI18n(<WeeklyPlanEmpty locale={locale} />, locale);

      expect(screen.getByText(NO_PLAN[locale].title)).toBeVisible();
      expect(screen.getByText(NO_PLAN[locale].text)).toBeVisible();
      expect(screen.queryByRole('button')).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByText(EMPTY[locale].title)).toBeNull();
    },
  );

  it.each(['en', 'uk'] as const)(
    'keeps only the read-only block: a stray canPlan shows no Create in %s (US-06-02-web AC-6)',
    (locale) => {
      const stray = { canPlan: true };
      renderWithI18n(<WeeklyPlanEmpty locale={locale} {...stray} />, locale);

      expect(screen.getByText(NO_PLAN[locale].title)).toBeVisible();
      expect(screen.queryByRole('button', { name: EMPTY[locale].create })).toBeNull();
      expect(screen.queryByText(EMPTY[locale].title)).toBeNull();
    },
  );
});
