import { screen } from '@testing-library/react';
import { redirect } from 'next/navigation';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { getWeekReview } from '@/lib/api/get-week-review';
import { renderWithI18n } from '@/test/render-with-i18n';
import { OverviewHeader } from '../overview-header';
import { ReflectionOverview } from '../reflection-overview';
import { WeekReviewFallback } from '../week-review-fallback';
import { ReflectionView } from '.';
import { WeekReviewGate } from './week-review-gate';

vi.mock('next/navigation', () => ({
  redirect: vi.fn(() => {
    throw new Error('NEXT_REDIRECT');
  }),
  RedirectType: { push: 'push', replace: 'replace' },
}));
vi.mock('@/features/auth', () => ({ redirectIfSessionEnded: vi.fn() }));
vi.mock('@/lib/api/get-week-review', () => ({ getWeekReview: vi.fn() }));

type Props = { children?: ReactNode; fallback?: ReactElement };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (Array.isArray(node)) {
    for (const child of node) collect(child, found);
    return found;
  }
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  return collect(node.props.children, found);
}

const view = async (searchParams: Record<string, string | string[]>, locale: 'en' | 'uk' = 'en') =>
  collect(await ReflectionView({ locale, searchParams: Promise.resolve(searchParams) }));
const ofType = (elements: ReactElement<Props>[], type: unknown) =>
  elements.find((element) => element.type === type);

beforeEach(() => {
  vi.mocked(redirect).mockClear();
  vi.mocked(getWeekReview).mockReset();
});

describe('ReflectionView without a week (AC-1, AC-5)', () => {
  it.each([
    ['en', 'Weekly Reflection', 'Review a past week, write your reflection and finalize it.'],
    [
      'uk',
      'Тижнева рефлексія',
      'Перегляньте минулий тиждень, запишіть рефлексію та фіналізуйте його.',
    ],
  ] as const)('shows the overview under its header in %s (AC-5)', async (locale, title, text) => {
    const elements = await view({}, locale);

    expect(ofType(elements, ReflectionOverview)).toBeDefined();
    expect(ofType(elements, WeekReviewGate)).toBeUndefined();
    renderWithI18n(ofType(elements, OverviewHeader)!, locale);
    expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(screen.getByText(text)).toBeInTheDocument();
    expect(getWeekReview).not.toHaveBeenCalled();
  });
});

describe('ReflectionView with a week that is no date (AC-5)', () => {
  it.each([
    ['an empty value', ''],
    ['a repeated key', ['2026-11-16', '2026-11-16']],
    ['a malformed value', 'abc'],
    ['a date with a time', '2026-11-16T00:00'],
  ])('replaces the URL with the overview for %s, reading nothing (AC-5)', async (_name, week) => {
    await expect(view({ week }, 'uk')).rejects.toThrow('NEXT_REDIRECT');

    expect(redirect).toHaveBeenCalledWith('/uk/reflection', 'replace');
    expect(getWeekReview).not.toHaveBeenCalled();
  });
});

describe('ReflectionView with a date (AC-5, AC-6)', () => {
  const boundaryOf = async (week: string) => ofType(await view({ week }), Suspense)!;

  it('shows the week and asks for no list (AC-5)', async () => {
    const elements = await view({ week: '2026-11-16' });

    expect(ofType(elements, WeekReviewGate)?.props).toEqual({ locale: 'en', week: '2026-11-16' });
    expect(ofType(elements, ReflectionOverview)).toBeUndefined();
    expect(ofType(elements, OverviewHeader)).toBeUndefined();
  });

  it('gives its boundary the week skeletons and another key per week (AC-6)', async () => {
    const first = await boundaryOf('2026-11-16');
    const second = await boundaryOf('2026-11-09');

    expect(first.props.fallback?.type).toBe(WeekReviewFallback);
    expect(first.key).not.toBeNull();
    expect(second.key).not.toBe(first.key);
  });
});
