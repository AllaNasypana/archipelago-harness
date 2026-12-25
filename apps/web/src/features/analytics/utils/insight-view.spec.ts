import type { DashboardInsight } from '@/lib/api/get-dashboard';
import type { InsightContext } from '../types';
import { insightView } from './insight-view';

const context = (locale: 'en' | 'uk'): InsightContext => ({
  locale,
  week: { period: 'current', weekStart: '2026-11-23' },
  unplannedMinutes: 492,
  canAddContribution: true,
});
const deviation = (actual: number, plannedAttention: number): DashboardInsight => ({
  kind: 'deviation',
  goalId: 'goal-1',
  goalName: 'Read books',
  plannedAttention,
  actual,
  deviation: actual - plannedAttention,
});

type Case = [string, DashboardInsight, [string, string], [string, string]];
const cases: Case[] = [
  [
    'missing activity',
    { kind: 'missing_activity' },
    ['Missing activity', 'The week has a confirmed plan, but no time is recorded yet.'],
    ['Немає активності', 'Тиждень має підтверджений план, але часу ще не записано.'],
  ],
  [
    'underallocated plan',
    { kind: 'underallocated_plan', unallocated: 10 },
    ['Underallocated plan', '10% of Planned Attention is not allocated to any goal.'],
    ['План розподілено не повністю', '10% запланованої уваги не розподілено на жодну ціль.'],
  ],
  [
    'unplanned attention',
    { kind: 'unplanned_attention', unplanned: 40 },
    [
      'Unplanned attention',
      '40.0% of the tracked time (8 h 12 min) went to goals outside the plan.',
    ],
    ['Незапланована увага', '40,0% записаного часу (8 год 12 хв) пішло на цілі поза планом.'],
  ],
  [
    'a deviation below the plan',
    deviation(40, 50),
    ['Below the plan: Read books', 'Actual 40.0%, Planned 50% (−10.0 pp).'],
    ['Менше, ніж у плані: Read books', 'Фактична 40,0%, запланована 50% (−10,0 в. п.).'],
  ],
  [
    'a deviation above the plan',
    deviation(65, 50),
    ['Above the plan: Read books', 'Actual 65.0%, Planned 50% (+15.0 pp).'],
    ['Більше, ніж у плані: Read books', 'Фактична 65,0%, запланована 50% (+15,0 в. п.).'],
  ],
];

describe('insightView (US-07-05-web AC-1)', () => {
  it.each(cases)(
    'gives the title and sentence of %s in en and uk (AC-1)',
    (_n, insight, en, uk) => {
      for (const [locale, [title, text]] of [
        ['en', en],
        ['uk', uk],
      ] as const) {
        expect(insightView(insight, context(locale))).toMatchObject({ title, text });
      }
    },
  );

  it.each([
    ['en', '<0.1%'],
    ['uk', '<0,1%'],
  ] as const)('shows an Unplanned share under 0.05 in %s as %s (AC-1)', (locale, share) => {
    const view = insightView({ kind: 'unplanned_attention', unplanned: 0.03 }, context(locale));

    expect(view.text.startsWith(share)).toBe(true);
  });
});
