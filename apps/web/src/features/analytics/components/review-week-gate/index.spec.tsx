import { screen } from '@testing-library/react';
import type { DashboardWeek } from '@/lib/api/get-dashboard';
import { reportDashboardSave } from '@/lib/utils/dashboard-save-store';
import { dashboardWeek, noTimeVersion } from '@/test/fixtures/dashboard-week';
import { renderWithI18n, TestProviders } from '@/test/render-with-i18n';
import { reportShown } from '@/test/report-shown';
import { requireDashboard } from '../../utils/require-dashboard';
import { ReviewWeekGate } from './index';

vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const read = vi.mocked(requireDashboard);
const props = (locale: 'en' | 'uk', period: string) => ({
  locale,
  searchParams: Promise.resolve({ period }),
});
const NAME = { en: 'Review Week', uk: 'Рефлексія тижня' } as const;

const previousWeek = (overrides: Partial<DashboardWeek> = {}) =>
  dashboardWeek({
    period: 'previous',
    weekStart: '2026-11-16',
    weekEnd: '2026-11-22',
    ...overrides,
  });

beforeEach(() => read.mockReset());

const STATES = [
  ['with a plan', {}],
  ['without a plan', { current: null }],
  ['without time', { trackedMinutes: 0, current: noTimeVersion() }],
] as const;

describe('ReviewWeekGate on a week that is not finalized (AC-1)', () => {
  it.each(
    (['en', 'uk'] as const).flatMap((locale) =>
      STATES.map(([state, overrides]) => [locale, state, overrides] as const),
    ),
  )(
    'in %s, %s, links to the reflection of the week that was read (AC-1)',
    async (locale, _state, overrides) => {
      read.mockResolvedValue(previousWeek(overrides));

      renderWithI18n(<>{await ReviewWeekGate(props(locale, 'previous'))}</>, locale);

      expect(screen.getAllByRole('link')).toHaveLength(1);
      expect(screen.getByRole('link', { name: NAME[locale] })).toHaveAttribute(
        'href',
        `/${locale}/reflection?week=2026-11-16`,
      );
      expect(read).toHaveBeenCalledWith(locale, 'previous');
    },
  );
});

describe('ReviewWeekGate without a week to review (AC-2)', () => {
  it.each([
    ['the Current Week with a plan', 'current', dashboardWeek()],
    ['the Current Week without a plan', 'current', dashboardWeek({ current: null })],
    ['a finalized week with a plan', 'previous', previousWeek({ finalization: 'finalized' })],
    [
      'a finalized week without a plan',
      'previous',
      previousWeek({ finalization: 'finalized', current: null }),
    ],
    [
      'a week before the first week of use',
      'previous',
      previousWeek({ finalization: 'outside_reflection', current: null }),
    ],
  ])('renders nothing for %s (AC-2)', async (_name, period, week) => {
    read.mockResolvedValue(week);

    const { container } = renderWithI18n(<>{await ReviewWeekGate(props('en', period))}</>);

    expect(container).toBeEmptyDOMElement();
  });
});

describe('ReviewWeekGate on a failed read (AC-4)', () => {
  const element = async () => <>{await ReviewWeekGate(props('en', 'previous'))}</>;
  const link = () => screen.queryByRole('link', { name: NAME.en });

  /** The gate's output on screen, its read reported as the body's reporter would. */
  async function renderShown() {
    read.mockResolvedValue(previousWeek());
    const view = renderWithI18n(await element());
    reportShown();
    return {
      reread: async (next: DashboardWeek | null) => {
        read.mockResolvedValue(next);
        view.rerender(<TestProviders>{await element()}</TestProviders>);
      },
    };
  }

  it('shows nothing when the first read fails (AC-4)', async () => {
    reportShown();
    read.mockResolvedValue(null);

    const { container } = renderWithI18n(await element());

    expect(container).toBeEmptyDOMElement();
  });

  it('keeps the link and its address over a failed re-read (AC-4)', async () => {
    const view = await renderShown();

    await view.reread(null);

    expect(link()).toHaveAttribute('href', '/en/reflection?week=2026-11-16');
  });

  it('drops the kept link once a save has outdated the values (AC-4)', async () => {
    const view = await renderShown();
    reportDashboardSave();

    await view.reread(null);

    expect(link()).toBeNull();
  });

  it('drops the link when a new answer says finalized (AC-4)', async () => {
    const view = await renderShown();

    await view.reread(previousWeek({ finalization: 'finalized' }));

    expect(link()).toBeNull();
  });
});
