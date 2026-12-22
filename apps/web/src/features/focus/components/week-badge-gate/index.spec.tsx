import { render, screen } from '@testing-library/react';
import { weekView } from '@/test/fixtures/week-view';
import { requireWeekView } from '../../utils/require-week-view';
import { WeekBadgeGate } from './index';

vi.mock('../../utils/require-week-view', () => ({ requireWeekView: vi.fn() }));

const read = vi.mocked(requireWeekView);
const props = (locale: string, query: Record<string, string | string[] | undefined> = {}) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(query),
});
const KINDS = [
  ['current', {}, 'Current week', 'Поточний тиждень', 'badge-success'],
  ['future', { kind: 'future' }, 'Future week', 'Майбутній тиждень', 'badge-info'],
  [
    'beyond',
    { kind: 'future', plannable: false },
    'Not open for planning yet',
    'Ще не відкрито для планування',
    'badge-neutral',
  ],
  [
    'past',
    { kind: 'past', plannable: false },
    'Past week · Not finalized',
    'Минулий тиждень · Не фіналізовано',
    'badge-neutral',
  ],
  [
    'finalized',
    { kind: 'past', plannable: false, finalized: true },
    'Past week · Finalized',
    'Минулий тиждень · Фіналізовано',
    'badge-neutral',
  ],
] as const;

beforeEach(() => {
  read.mockReset();
});

describe('WeekBadgeGate (US-06-19-web AC-5)', () => {
  it('reads the week view of the locale, week and tab of the URL (AC-1)', async () => {
    read.mockResolvedValue(weekView());

    await WeekBadgeGate(props('uk', { week: '2026-11-23', tab: 'history' }));

    expect(read).toHaveBeenCalledExactlyOnceWith('uk', '2026-11-23', 'history');
  });

  it('reads the current week for a URL without a week, Plan for an unknown tab (AC-1, AC-6)', async () => {
    read.mockResolvedValue(weekView());

    await WeekBadgeGate(props('en', { tab: 'x' }));

    expect(read).toHaveBeenCalledExactlyOnceWith('en', undefined, 'plan');
  });

  it.each(KINDS)(
    'shows the %s badge in en and uk, in its tone, by text (AC-5)',
    async (_kind, patch, en, uk, tone) => {
      read.mockResolvedValue(weekView(patch));

      for (const [locale, text] of [
        ['en', en],
        ['uk', uk],
      ] as const) {
        const { unmount } = render((await WeekBadgeGate(props(locale))) as never);

        expect(screen.getByText(text)).toHaveClass('badge', tone);
        unmount();
      }
    },
  );

  it('gives only the finalized badge a lock icon (AC-5)', async () => {
    for (const [, patch, en, , ,] of KINDS) {
      read.mockResolvedValue(weekView(patch));
      const { container, unmount } = render((await WeekBadgeGate(props('en'))) as never);

      expect(screen.getByText(en).querySelector('svg') !== null).toBe(
        en === 'Past week · Finalized',
      );
      expect(container.querySelector('svg[aria-hidden="true"]') !== null).toBe(
        en === 'Past week · Finalized',
      );
      unmount();
    }
  });

  it('renders no badge when the week could not be read (AC-7)', async () => {
    read.mockResolvedValue(null);

    expect(await WeekBadgeGate(props('en'))).toBeNull();
  });
});
