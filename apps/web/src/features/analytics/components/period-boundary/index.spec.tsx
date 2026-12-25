import { act, render, screen } from '@testing-library/react';
import { startTransition, use, type ReactNode } from 'react';
import { KeyedByPeriod } from './keyed-by-period';

const never = new Promise<never>(() => {});
function Pending(): ReactNode {
  return use(never);
}

const boundary = (period: string | undefined, children: ReactNode) =>
  KeyedByPeriod({
    searchParams: Promise.resolve(period === undefined ? {} : { period }),
    fallback: <p>skeleton</p>,
    children,
  });

describe('PeriodBoundary, keyed by the period (AC-5)', () => {
  it.each([
    [undefined, 'previous'],
    ['previous', 'current'],
  ])('shows the fallback, not the old week, from %s to %s (AC-5)', async (from, to) => {
    const { rerender } = render(await boundary(from, <p>old week</p>));
    const next = await boundary(to, <Pending />);

    await act(async () => startTransition(() => rerender(next)));

    expect(screen.getByText('skeleton')).toBeVisible();
    expect(screen.queryByText('old week')).toBeNull();
  });

  it.each([
    ['previous', 'previous'],
    [undefined, 'current'],
    ['current', 'next'],
    ['next', undefined],
  ])('keeps the old content in a transition from %s to %s (AC-5)', async (from, to) => {
    const { rerender } = render(await boundary(from, <p>old week</p>));
    const next = await boundary(to, <Pending />);

    await act(async () => startTransition(() => rerender(next)));

    expect(screen.getByText('old week')).toBeVisible();
    expect(screen.queryByText('skeleton')).toBeNull();
  });
});
