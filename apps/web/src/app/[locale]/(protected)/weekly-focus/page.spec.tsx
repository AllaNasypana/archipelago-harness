import { render, screen } from '@testing-library/react';
import { use } from 'react';
import WeeklyFocusPage, { generateMetadata } from './page';

const never = new Promise<never>(() => {});
vi.mock('@/features/focus', () => ({
  WeekBadgeGate: () => use(never),
  WeekBannerGate: () => use(never),
  WeekControlGate: () => use(never),
  WeekControlFallback: () => <div data-testid="control-fallback" />,
  WeekTabGate: () => use(never),
  WeekTabFallback: () => <div data-testid="tab-fallback" />,
  WeekTabs: () => <nav aria-label="tabs">Plan</nav>,
  WeekTabsFallback: () => <div data-testid="tabs-fallback" />,
}));

const props = (locale: string) => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve({ week: '2026-11-23' }),
});

describe('weekly focus page (US-06-19-web AC-7)', () => {
  it.each([
    ['en', 'Weekly Focus · Archipelago'],
    ['uk', 'Тижневий фокус · Archipelago'],
  ])('sets the %s tab title (AC-7)', async (locale, title) => {
    expect(await generateMetadata(props(locale) as never)).toEqual({ title });
  });

  it.each([
    [
      'en',
      'Weekly Focus',
      'Choose where your attention goes this week and compare it with the time you record.',
    ],
    [
      'uk',
      'Тижневий фокус',
      'Оберіть, куди піде ваша увага цього тижня, і порівняйте це із записаним часом.',
    ],
  ])(
    'shows the static title, subtitle and tabs in %s while every gate suspends (AC-7)',
    async (locale, heading, subtitle) => {
      render(await WeeklyFocusPage(props(locale) as never));

      expect(screen.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      expect(screen.getByText(subtitle)).toBeVisible();
      expect(screen.getByRole('navigation', { name: 'tabs' })).toBeVisible();
    },
  );

  it('stands a skeleton control and a skeleton card in for the gates, with no badge or banner (AC-7)', async () => {
    const { container } = render(await WeeklyFocusPage(props('en') as never));

    expect(screen.getByTestId('control-fallback')).toBeVisible();
    expect(screen.getByTestId('tab-fallback')).toBeVisible();
    expect(screen.queryByTestId('tabs-fallback')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(container.querySelector('.badge')).toBeNull();
  });
});
