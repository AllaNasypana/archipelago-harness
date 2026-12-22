import { screen } from '@testing-library/react';
import { getMessages } from '@/features/i18n';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NoPlanBlock } from './no-plan-block';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const TEXT = {
  en: {
    text: 'Versions appear here after you confirm a weekly plan.',
    compareText: 'Confirm a weekly plan to compare it with the time you record.',
    pastText: 'No weekly plan was confirmed for this week, so there is nothing to show here.',
    link: 'Go to Plan',
  },
  uk: {
    text: 'Версії зʼявляться тут після підтвердження тижневого плану.',
    compareText: 'Підтвердіть тижневий план, щоб порівняти його із записаним часом.',
    pastText: 'Для цього тижня тижневий план не підтверджено, тож показати тут нічого.',
    link: 'Перейти до плану',
  },
} as const;
const HREF = { en: '/en/weekly-focus?week=2026-11-30', uk: '/uk/weekly-focus?week=2026-11-30' };

describe('NoPlanBlock on History (US-06-10-web AC-4, AC-5)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the text and a Go to Plan link to the Plan tab of the week in %s (AC-4)',
    (locale) => {
      renderWithI18n(<NoPlanBlock locale={locale} tab="history" planHref={HREF[locale]} />, locale);

      expect(screen.getByText(getMessages(locale).focus.plan.noPlan.title)).toBeVisible();
      expect(screen.getByText(TEXT[locale].text)).toBeVisible();
      expect(screen.queryByText(TEXT[locale].pastText)).toBeNull();
      const link = screen.getByRole('link', { name: TEXT[locale].link });
      expect(link).toHaveAttribute('href', HREF[locale]);
      expect(link).toHaveAttribute('data-week-focus', 'tab');
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the title and the past text with no link when there is no plan link in %s (AC-5)',
    (locale) => {
      renderWithI18n(<NoPlanBlock locale={locale} tab="history" planHref={null} />, locale);

      expect(screen.getByText(getMessages(locale).focus.plan.noPlan.title)).toBeVisible();
      expect(screen.getByText(TEXT[locale].pastText)).toBeVisible();
      expect(screen.queryByText(TEXT[locale].text)).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );

  it('shows the History icon (AC-4)', () => {
    const { container } = renderWithI18n(<NoPlanBlock locale="en" tab="history" planHref={null} />);

    expect(container.querySelector('svg.lucide-history')).toBeInTheDocument();
  });
});

describe('NoPlanBlock on Comparison (US-06-11-web AC-6)', () => {
  it.each(['en', 'uk'] as const)(
    'shows the title, the compare text and a Go to Plan link to the Plan tab of the week in %s (AC-6)',
    (locale) => {
      renderWithI18n(
        <NoPlanBlock locale={locale} tab="comparison" planHref={HREF[locale]} />,
        locale,
      );

      expect(screen.getByText(getMessages(locale).focus.plan.noPlan.title)).toBeVisible();
      expect(screen.getByText(TEXT[locale].compareText)).toBeVisible();
      expect(screen.queryByText(TEXT[locale].text)).toBeNull();
      const link = screen.getByRole('link', { name: TEXT[locale].link });
      expect(link).toHaveAttribute('href', HREF[locale]);
      expect(link).toHaveAttribute('data-week-focus', 'tab');
    },
  );

  it.each(['en', 'uk'] as const)(
    'shows the past text with no link when there is no plan link in %s (AC-6)',
    (locale) => {
      renderWithI18n(<NoPlanBlock locale={locale} tab="comparison" planHref={null} />, locale);

      expect(screen.getByText(TEXT[locale].pastText)).toBeVisible();
      expect(screen.queryByText(TEXT[locale].compareText)).toBeNull();
      expect(screen.queryByRole('link')).toBeNull();
    },
  );

  it('shows the chart icon, not the History one, and no table or percentage (AC-6)', () => {
    const { container } = renderWithI18n(
      <NoPlanBlock locale="en" tab="comparison" planHref={HREF.en} />,
    );

    expect(container.querySelector('svg.lucide-chart-no-axes-column')).toBeInTheDocument();
    expect(container.querySelector('svg.lucide-history')).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
    expect(container.textContent).not.toMatch(/%/);
  });
});
