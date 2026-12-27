import { screen } from '@testing-library/react';
import { currentVersion } from '@/test/fixtures/week-review';
import { renderWithI18n } from '@/test/render-with-i18n';
import { SummaryCards } from '.';

describe('SummaryCards (AC-1)', () => {
  it.each([
    [false, 'All time recorded this week, planned or not'],
    [true, 'All time recorded that week, planned or not'],
  ])('with isPast %s names the week (AC-1)', (isPast, line) => {
    renderWithI18n(
      <SummaryCards locale="en" isPast={isPast} trackedMinutes={100} version={currentVersion()} />,
    );

    expect(screen.getByRole('region', { name: 'Summary' })).toHaveTextContent(line);
  });
});
