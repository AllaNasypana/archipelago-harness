import { screen, within } from '@testing-library/react';
import type { DashboardInsight, DashboardPeriod } from '@/lib/api/get-dashboard';
import { dashboardVersion } from '@/test/fixtures/dashboard-week';
import { renderWithI18n } from '@/test/render-with-i18n';
import { InsightsSection } from './insights-section';

type Locale = 'en' | 'uk';
const TITLE = { en: 'Insights', uk: 'Спостереження' } as const;

function renderSection(
  insights: DashboardInsight[],
  { locale = 'en' as Locale, period = 'current' as DashboardPeriod, canAdd = true } = {},
) {
  renderWithI18n(
    <InsightsSection
      locale={locale}
      week={{ period, weekStart: '2026-11-23' }}
      version={dashboardVersion({ insights })}
      canAddContribution={canAdd}
    />,
    locale,
  );
  return within(screen.getByRole('region', { name: TITLE[locale] }));
}

const deviation = (goalId: string, goalName: string): DashboardInsight => ({
  kind: 'deviation',
  goalId,
  goalName,
  plannedAttention: 40,
  actual: 20,
  deviation: -20,
});

describe('InsightsSection list (AC-1)', () => {
  it('holds one list with the four insights in the order given (AC-1)', () => {
    const section = renderSection([
      { kind: 'underallocated_plan', unallocated: 10 },
      { kind: 'unplanned_attention', unplanned: 40 },
      deviation('goal-1', 'Zumba'),
      deviation('goal-2', 'Art'),
    ]);

    expect(section.getAllByRole('list')).toHaveLength(1);
    const items = section.getAllByRole('listitem');
    expect(items).toHaveLength(4);
    [
      'Underallocated plan',
      'Unplanned attention',
      'Below the plan: Zumba',
      'Below the plan: Art',
    ].forEach((title, index) => {
      expect(within(items[index]!).getByText(title)).toBeVisible();
    });
  });
});

describe('InsightsSection without an insight (AC-3)', () => {
  it.each([
    ['en', 'current', 'Nothing stands out this week: the recorded time follows the plan.'],
    ['en', 'previous', 'Nothing stands out that week: the recorded time follows the plan.'],
    ['uk', 'current', 'Цього тижня нічого не вирізняється: записаний час відповідає плану.'],
    ['uk', 'previous', 'Того тижня нічого не вирізнялося: записаний час відповідає плану.'],
  ] as const)('says so in one line in %s on the %s week (AC-3)', (locale, period, line) => {
    const section = renderSection([], { locale, period });

    expect(section.getByText(line)).toBeVisible();
    expect(section.queryByRole('list')).toBeNull();
    expect(section.queryByRole('link')).toBeNull();
  });
});

describe('InsightsSection links (AC-4)', () => {
  it.each([
    [
      'en',
      'That week has a confirmed plan, but no time is recorded.',
      '10% of Planned Attention is not allocated to any goal.',
    ],
    [
      'uk',
      'Той тиждень має підтверджений план, але часу не записано.',
      '10% запланованої уваги не розподілено на жодну ціль.',
    ],
  ] as const)(
    'has no link on the Previous Week, with the past text, in %s (AC-4)',
    (locale, missing, underallocated) => {
      const section = renderSection(
        [{ kind: 'missing_activity' }, { kind: 'underallocated_plan', unallocated: 10 }],
        { locale, period: 'previous', canAdd: false },
      );

      expect(section.getByText(missing)).toBeVisible();
      expect(section.getByText(underallocated)).toBeVisible();
      expect(section.queryByRole('link')).toBeNull();
    },
  );

  it('has no link for Unplanned Attention and deviations in the current week (AC-4)', () => {
    const section = renderSection([
      { kind: 'unplanned_attention', unplanned: 40 },
      deviation('goal-1', 'Art'),
    ]);

    expect(section.getAllByRole('listitem')).toHaveLength(2);
    expect(section.queryByRole('link')).toBeNull();
  });
});
