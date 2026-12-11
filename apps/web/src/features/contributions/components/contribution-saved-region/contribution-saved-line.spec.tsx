import { screen } from '@testing-library/react';
import { toast } from 'sonner';
import { formatCalendarDate } from '@/features/i18n';
import {
  GOAL,
  IN_CURRENT_WEEK,
  OTHER_GOAL_ENTRY,
  OUTSIDE_DATES,
  OUTSIDE_NO_WEEK,
  PAGE,
  Reporter,
  renderOwned,
  setUrl,
  WEEK,
} from '@/test/saved-contribution-harness';
import { ContributionSavedLine } from './contribution-saved-line';

const nav = vi.hoisted(() => ({ pathname: '/en/contributions', search: '' }));
vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams(nav.search),
  usePathname: () => nav.pathname,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('sonner', () => ({
  toast: Object.assign(vi.fn(), {
    success: vi.fn(),
    error: vi.fn(),
    message: vi.fn(),
    dismiss: vi.fn(),
  }),
}));

const ENTRIES = {
  outside: OUTSIDE_DATES,
  'outside, no week': OUTSIDE_NO_WEEK,
  inside: IN_CURRENT_WEEK,
  'other goal': OTHER_GOAL_ENTRY,
};

beforeEach(() => {
  vi.clearAllMocks();
  setUrl(nav, PAGE);
});
afterEach(() => {
  window.history.replaceState({}, '', '/');
});

async function saved(name: keyof typeof ENTRIES, locale: 'en' | 'uk' = 'en', week = WEEK) {
  const view = renderOwned(
    <>
      <Reporter entries={ENTRIES} />
      <ContributionSavedLine locale={locale} currentWeek={week} />
    </>,
    locale,
  );
  await view.user.click(screen.getByRole('button', { name: `save ${name}` }));
  return view;
}

describe('ContributionSavedLine (AC-1, AC-3, AC-4)', () => {
  it.each([
    ['en', 'Show that week', 'Close'],
    ['uk', 'Показати той тиждень', 'Закрити'],
  ] as const)(
    'shows the %s text with the formatted date, the link and Close for an entry outside the dates (AC-1, AC-3, AC-4)',
    async (locale, link, close) => {
      setUrl(nav, `/${locale}/contributions`);
      await saved('outside', locale);

      const date = formatCalendarDate(locale, OUTSIDE_DATES.date);
      expect(
        screen.getByText(
          locale === 'en'
            ? `Contribution for ${date} saved. It is outside the dates shown.`
            : `Внесок за ${date} збережено. Він поза показаними датами.`,
        ),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: link })).toHaveAttribute(
        'href',
        `/${locale}/contributions?from=2026-11-30&to=2026-12-06`,
      );
      expect(screen.getByRole('button', { name: close })).toBeInTheDocument();
    },
  );

  it('says the filters when the date is inside but the Goal is not the filtered one (AC-1)', async () => {
    setUrl(nav, PAGE, `goalId=${GOAL}`);
    await saved('other goal');

    expect(screen.getByText(/It is outside the filters shown\./)).toBeInTheDocument();
  });

  it('links the bare list for the current week (AC-3)', async () => {
    setUrl(nav, PAGE, `goalId=${GOAL}`);
    await saved('other goal');

    expect(screen.getByRole('link', { name: 'Show that week' })).toHaveAttribute(
      'href',
      '/en/contributions',
    );
  });

  it('has no link without a week, the text and Close stay (AC-3, AC-6)', async () => {
    await saved('outside, no week');

    expect(screen.getByText(/saved\. It is outside the dates shown\./)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Show that week' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('shows nothing for an entry inside the list (AC-2)', async () => {
    await saved('inside');

    expect(screen.queryByText(/saved\./)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
  });

  it('shows nothing when the api week is unreadable (AC-1)', async () => {
    await saved('outside', 'en', null as never);

    expect(screen.queryByText(/saved\./)).toBeNull();
  });

  it('shows nothing before a save (AC-1)', () => {
    renderOwned(<ContributionSavedLine locale="en" currentWeek={WEEK} />);

    expect(screen.queryByText(/saved\./)).toBeNull();
  });

  it('shows no notification (AC-1, FR-049)', async () => {
    await saved('outside');

    for (const method of [toast, toast.success, toast.error, toast.message]) {
      expect(method).not.toHaveBeenCalled();
    }
  });

  it('Close removes the line and focuses the control that opened the dialog (AC-4)', async () => {
    const { user } = await saved('outside');
    await user.click(screen.getByRole('button', { name: 'Add Contribution' }));

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByText(/saved\./)).toBeNull();
    expect(screen.getByRole('button', { name: 'Add Contribution' })).toHaveFocus();
  });

  it('Close focuses the page title when the opener is gone (AC-4)', async () => {
    const { user } = await saved('outside');
    const opener = screen.getByRole('button', { name: 'Add Contribution' });
    await user.click(opener);
    opener.remove();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.getByRole('heading', { name: 'Contributions' })).toHaveFocus();
  });

  it('is replaced by the next outside save and removed by an inside one (AC-2, AC-4)', async () => {
    const { user } = await saved('outside');

    await user.click(screen.getByRole('button', { name: 'save inside' }));

    expect(screen.queryByText(/saved\./)).toBeNull();
  });
});
