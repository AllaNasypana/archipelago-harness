import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { SummarySkeleton } from '.';

describe('SummarySkeleton (AC-6)', () => {
  it.each([1, 3])('shows %d section skeletons under one status (AC-6)', (sections) => {
    const { container } = renderWithI18n(<SummarySkeleton sections={sections} />);

    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(container.querySelectorAll('.section-card')).toHaveLength(sections);
  });
});
