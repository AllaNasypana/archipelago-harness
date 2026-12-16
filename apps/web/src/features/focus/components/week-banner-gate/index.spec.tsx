import { render, screen } from '@testing-library/react';
import { weekView } from '@/test/fixtures/week-view';
import { requireWeekView } from '../../utils/require-week-view';
import { WeekBannerGate } from './index';

vi.mock('../../utils/require-week-view', () => ({ requireWeekView: vi.fn() }));

const read = vi.mocked(requireWeekView);
const props = (locale: string, query: Record<string, string | string[] | undefined> = {}) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(query),
});
const PAST = { kind: 'past', plannable: false } as const;
const FINALIZED = { kind: 'past', plannable: false, finalized: true } as const;
const TEXT = {
  en: {
    pastTitle: 'This is a past week',
    pastText:
      'The weekly plan is read-only. The week is not finalized yet, so its time can still be corrected in Contributions.',
    finalizedTitle: 'This week is finalized',
    finalizedText:
      'The weekly plan, its versions and the recorded time of this week are locked and cannot be changed.',
  },
  uk: {
    pastTitle: 'Це минулий тиждень',
    pastText:
      'Тижневий план доступний лише для перегляду. Тиждень ще не фіналізовано, тож його час можна виправити у Внесках.',
    finalizedTitle: 'Цей тиждень фіналізовано',
    finalizedText:
      'Тижневий план, його версії та записаний час цього тижня заблоковано, їх не можна змінити.',
  },
} as const;

beforeEach(() => {
  read.mockReset();
});

describe('WeekBannerGate (US-06-19-web AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the not finalized past banner in %s, as an info status (AC-5)',
    async (locale) => {
      read.mockResolvedValue(weekView(PAST));

      render((await WeekBannerGate(props(locale, { week: '2026-11-09' }))) as never);

      expect(screen.getByRole('status')).toBeVisible();
      expect(screen.getByRole('heading', { name: TEXT[locale].pastTitle })).toBeVisible();
      expect(screen.getByText(TEXT[locale].pastText)).toBeVisible();
      expect(read).toHaveBeenCalledExactlyOnceWith(locale, '2026-11-09', 'plan');
    },
  );

  it.each(['en', 'uk'] as const)('shows the finalized banner in %s (AC-5)', async (locale) => {
    read.mockResolvedValue(weekView(FINALIZED));

    render((await WeekBannerGate(props(locale))) as never);

    expect(screen.getByRole('status')).toBeVisible();
    expect(screen.getByRole('heading', { name: TEXT[locale].finalizedTitle })).toBeVisible();
    expect(screen.getByText(TEXT[locale].finalizedText)).toBeVisible();
    expect(screen.queryByText(TEXT[locale].pastTitle)).toBeNull();
  });

  it.each([
    ['the current week', {}],
    ['a future week', { kind: 'future' }],
    ['a future week not open for planning', { kind: 'future', plannable: false }],
  ] as const)('shows no banner for %s (AC-5)', async (_name, patch) => {
    read.mockResolvedValue(weekView(patch));

    expect(await WeekBannerGate(props('en'))).toBeNull();
  });

  it('shows no banner when the week could not be read (AC-7)', async () => {
    read.mockResolvedValue(null);

    expect(await WeekBannerGate(props('en'))).toBeNull();
  });
});
