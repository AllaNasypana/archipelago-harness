import { screen } from '@testing-library/react';
import Link from 'next/link';
import { renderWithI18n } from '@/test/render-with-i18n';
import { NoPlanComparison } from '.';

describe('NoPlanComparison (AC-4)', () => {
  const step = <Link href="/en/focus">Create Weekly Plan</Link>;

  it.each([
    ['/en/contributions', ['/en/focus', '/en/contributions']],
    [null, []],
  ])('with the link %s offers the step before it, or nothing (AC-4)', (href, hrefs) => {
    renderWithI18n(<NoPlanComparison locale="en" isPast contributionsHref={href} step={step} />);

    expect(screen.getByText('No confirmed plan')).toBeInTheDocument();
    expect(screen.queryAllByRole('link').map((link) => link.getAttribute('href'))).toEqual(hrefs);
  });
});
