import { render, screen } from '@testing-library/react';
import { SummaryGrid } from '.';

describe('SummaryGrid (AC-1)', () => {
  it('is a description list around its cards (AC-1)', () => {
    const { container } = render(
      <SummaryGrid>
        <div>card</div>
      </SummaryGrid>,
    );

    expect(container.querySelector('dl')).toContainElement(screen.getByText('card'));
  });
});
