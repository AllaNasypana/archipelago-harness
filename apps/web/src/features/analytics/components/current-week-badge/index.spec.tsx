import { render, screen } from '@testing-library/react';
import { getDashboard } from '@/lib/api/get-dashboard';
import { requireDashboard } from '../../utils/require-dashboard';
import { CurrentWeekBadge } from './index';

vi.mock('@/lib/api/get-dashboard', () => ({ getDashboard: vi.fn() }));
vi.mock('../../utils/require-dashboard', () => ({ requireDashboard: vi.fn() }));

const props = (locale: 'en' | 'uk', period?: string) => ({
  locale,
  searchParams: Promise.resolve(period === undefined ? {} : { period }),
});

afterEach(() => {
  expect(getDashboard).not.toHaveBeenCalled();
  expect(requireDashboard).not.toHaveBeenCalled();
});

describe('CurrentWeekBadge (AC-1)', () => {
  it.each([
    ['en', 'Current week', undefined],
    ['en', 'Current week', 'current'],
    ['en', 'Current week', 'next'],
    ['uk', 'Поточний тиждень', undefined],
    ['uk', 'Поточний тиждень', 'current'],
    ['uk', 'Поточний тиждень', 'next'],
  ] as const)(
    'shows the badge in %s for the period %#: %s (AC-1)',
    async (locale, text, period) => {
      render(await CurrentWeekBadge(props(locale, period)));

      expect(screen.getByText(text)).toHaveClass('badge', 'badge-success', 'whitespace-nowrap');
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows nothing on the Previous Week in %s (AC-1)',
    async (locale) => {
      expect(await CurrentWeekBadge(props(locale, 'previous'))).toBeNull();
    },
  );
});
