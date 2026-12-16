import { screen, within } from '@testing-library/react';
import type { Locale } from '@/features/i18n';
import { planGoal, planVersion, weeklyPlan } from '@/test/fixtures/weekly-plan';
import { renderWithI18n } from '@/test/render-with-i18n';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { WeeklyPlanView } from './weekly-plan-view';

const TITLE = { en: 'Weekly Plan', uk: 'Тижневий план' } as const;
const CONFIRMED = { en: 'Confirmed', uk: 'Підтверджено' } as const;
const KEPT = {
  en: 'Original Plan v1 is kept in Version History',
  uk: 'Початковий план v1 збережено в історії версій',
} as const;
const HINT = {
  en: 'A goal of this plan is no longer active. It stays in the plan as it was confirmed.',
  uk: 'Одна з цілей цього плану більше не активна. Вона залишається в плані, як його було підтверджено.',
} as const;
const KYIV_INSTANT = '2026-11-27T22:30:00Z';
const TIME = { en: 'Nov 28, 2026, 12:30 AM', uk: '28 лист. 2026 р., 00:30' } as const;

function show(read = weeklyPlan(), locale: Locale = 'en') {
  return renderWithI18n(
    <>
      <h2 id={WEEK_TAB_TITLE_ID}>{TITLE[locale]}</h2>
      <WeeklyPlanView read={read} locale={locale} />
    </>,
    locale,
  );
}

describe('WeeklyPlanView (US-06-03-web AC-1, AC-3)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the confirmation time in the time zone of the response, not UTC, in %s (AC-1, ADR-020)',
    (locale) => {
      show(
        weeklyPlan({
          timeZone: 'Europe/Kyiv',
          plan: planVersion({ confirmedAt: KYIV_INSTANT }),
        }),
        locale,
      );

      const time = screen.getByText(TIME[locale]);
      expect(time.tagName).toBe('TIME');
      expect(time).toHaveAttribute('datetime', KYIV_INSTANT);
      expect(time.closest('p')).toHaveTextContent(CONFIRMED[locale]);
    },
  );

  it.each(['en', 'uk'] as const)(
    'adds that the Original Plan is kept in Version History for a version above 1 in %s (AC-1)',
    (locale) => {
      show(weeklyPlan({ plan: planVersion({ version: 2 }) }), locale);

      expect(screen.getByText(CONFIRMED[locale], { exact: false }).closest('p')).toHaveTextContent(
        KEPT[locale],
      );
    },
  );

  it('does not mention the kept Original Plan for version 1 (AC-1)', () => {
    show(weeklyPlan({ plan: planVersion({ version: 1 }) }));

    expect(screen.queryByText(KEPT.en, { exact: false })).toBeNull();
  });

  it('shows the table of the plan named Weekly Plan (AC-1)', () => {
    show();

    const table = screen.getByRole('table', { name: 'Weekly Plan' });
    expect(within(table).getByRole('link', { name: 'Read books' })).toBeVisible();
  });

  it.each(['en', 'uk'] as const)(
    'shows one warning line under the table when a row has a badge, in %s (AC-3)',
    (locale) => {
      show(
        weeklyPlan({
          plan: planVersion({
            goals: [
              planGoal({ archived: true }),
              planGoal({ goalId: 'goal-2', name: 'Two', completed: true }),
            ],
          }),
        }),
        locale,
      );

      const hint = screen.getByText(HINT[locale]);
      expect(hint).toBeVisible();
      expect(screen.getAllByText(HINT[locale])).toHaveLength(1);
      expect(hint.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    },
  );

  it('shows no warning line when no row has a badge (AC-3)', () => {
    show();

    expect(screen.queryByText(HINT.en)).toBeNull();
  });
});
