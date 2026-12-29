import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { PillLinkSkeletonRow } from '@/components/ui/pill-link-skeleton-row';
import {
  CurrentWeekBadge,
  PeriodBoundary,
  DashboardFallback,
  DashboardGate,
  PastWeekBadgeGate,
  PeriodPills,
  PlanLinkGate,
  ReviewWeekGate,
  UpdatedNotice,
  WeekRangeFallback,
  WeekRangeGate,
} from '@/features/analytics';
import DashboardPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ requireAccount: vi.fn(), UnverifiedBannerGate: () => null }));
// Every export of the feature becomes its own empty component.
vi.mock('@/features/analytics', async (importOriginal) =>
  Object.fromEntries(Object.keys(await importOriginal<object>()).map((key) => [key, () => null])),
);

type Props = {
  children?: ReactNode;
  fallback?: ReactElement<Props> | null;
  subtitleSlot?: ReactElement<Props>;
  actions?: ReactElement<Props>;
  className?: string;
  title?: string;
  count?: number;
  locale?: string;
  searchParams?: unknown;
};

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const never = new Promise<never>(() => {});
const searchParams = Promise.resolve({ period: 'previous' });
const props = (locale: string, query: Promise<unknown> = searchParams) =>
  ({ params: Promise.resolve({ locale }), searchParams: query }) as never;
const page = async (locale: string, query?: Promise<unknown>) =>
  collect(await DashboardPage(props(locale, query)));
const only = (elements: ReactElement<Props>[], type: unknown) => {
  const found = elements.filter((element) => element.type === type);
  expect(found).toHaveLength(1);
  return found[0]!;
};

describe('dashboard page', () => {
  it.each([
    ['en', 'Alignment Dashboard'],
    ['uk', 'Дашборд узгодженості'],
  ])(
    'shows the header, the pills and the cards in that order in %s (AC-1)',
    async (locale, title) => {
      const elements = await page(locale);

      expect(only(elements, PageHeader).props.title).toBe(title);
      const order = elements.map((element) => element.type);
      expect(order).toContain(PeriodPills);
      expect(order.indexOf(PageHeader)).toBeLessThan(order.indexOf(PeriodPills));
      expect(order.indexOf(PeriodPills)).toBeLessThan(order.indexOf(DashboardGate));
      expect(order).not.toContain('p');
    },
  );

  it('puts each read in a PeriodBoundary with its fallback (AC-5)', async () => {
    const elements = await page('en');

    const range = only(elements, PageHeader).props.subtitleSlot!;
    const bodies = elements.filter((element) => element.type === PeriodBoundary);
    // The badge of a past week has its own boundary, in the title.
    expect(bodies).toHaveLength(2);
    const cards = bodies.find((body) =>
      collect(body.props.children).some((element) => element.type === DashboardGate),
    )!;
    for (const [boundary, fallback, gate] of [
      [range, WeekRangeFallback, WeekRangeGate],
      [cards, DashboardFallback, DashboardGate],
    ] as const) {
      expect(boundary.type).toBe(PeriodBoundary);
      expect(boundary.props.searchParams).toBe(searchParams);
      expect(boundary.props.fallback?.type).toBe(fallback);
      const inside = only(collect(boundary.props.children), gate);
      expect(inside.props).toEqual({ locale: 'en', searchParams });
    }
  });

  it('puts the plan link in the header actions in its own PeriodBoundary (AC-6, AC-7)', async () => {
    const elements = await page('en');

    const link = only(elements, PageHeader).props.actions;
    expect(link?.type).toBe(PeriodBoundary);
    expect(link?.props.searchParams).toBe(searchParams);
    expect(link?.props.fallback).toBeNull();
    const inside = only(collect(link?.props.children), PlanLinkGate);
    expect(inside.props).toEqual({ locale: 'en', searchParams });
  });

  it('puts Review Week after the plan link in that one boundary (AC-1)', async () => {
    const elements = await page('en');

    const actions = only(elements, PageHeader).props.actions;
    expect(actions?.type).toBe(PeriodBoundary);
    const gates = collect(actions?.props.children).filter(
      (element) => element.type === PlanLinkGate || element.type === ReviewWeekGate,
    );
    expect(gates.map((gate) => gate.type)).toEqual([PlanLinkGate, ReviewWeekGate]);
    for (const gate of gates) expect(gate.props).toEqual({ locale: 'en', searchParams });
  });

  it('puts the past week badge in the title in its own PeriodBoundary (US-07-07-web AC-5)', async () => {
    const elements = await page('en');

    const title = collect(only(elements, PageHeader));
    const badge = only(title, PeriodBoundary);
    expect(badge.props.searchParams).toBe(searchParams);
    expect(badge.props.fallback).toBeNull();
    const inside = only(collect(badge.props.children), PastWeekBadgeGate);
    expect(inside.props).toEqual({ locale: 'en', searchParams });
  });

  it('draws the Updated region after the pills and before the body, in the static frame (US-07-08-web AC-2)', async () => {
    const elements = await page('en');

    const notice = only(elements, UpdatedNotice);
    const gate = only(elements, DashboardGate);
    const body = elements.find(
      (element) =>
        element.type === PeriodBoundary && collect(element.props.children).includes(gate),
    )!;
    const at = elements.indexOf(notice);
    expect(elements.indexOf(only(elements, PeriodPills))).toBeLessThan(at);
    expect(at).toBeLessThan(elements.indexOf(body));
    const boundaries = elements.filter(
      (element) => element.type === Suspense || element.type === PeriodBoundary,
    );
    for (const boundary of boundaries) {
      expect(collect(boundary.props.children)).not.toContain(notice);
    }
  });

  it('resolves its frame while the URL and the reads never settle (AC-5)', async () => {
    const elements = await page('en', never);

    const boundaries = elements.filter((element) => element.type === Suspense);
    const around = (type: unknown) =>
      boundaries.find((boundary) =>
        collect(boundary.props.children).some((element) => element.type === type),
      );
    const pills = around(PeriodPills)?.props.fallback;
    expect(pills?.type).toBe(PillLinkSkeletonRow);
    expect(pills?.props.count).toBe(2);
    expect(around(CurrentWeekBadge)?.props.fallback).toBeNull();
    const badge = only(collect(around(CurrentWeekBadge)), CurrentWeekBadge);
    expect(badge.props).toEqual({ locale: 'en', searchParams: never });
  });

  it.each([
    ['en', 'Alignment Dashboard · Archipelago'],
    ['uk', 'Дашборд узгодженості · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(props(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(DashboardPage(props('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
