import { screen } from '@testing-library/react';
import { planGoal } from '@/test/fixtures/weekly-plan';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PlanGoalCell } from './plan-goal-cell';

function show(label?: string) {
  renderWithI18n(
    <table>
      <tbody>
        <tr>
          <PlanGoalCell goal={planGoal({ archived: true })} locale="en" needsReviewLabel={label} />
        </tr>
      </tbody>
    </table>,
  );
  return screen.getByRole('rowheader');
}

describe('PlanGoalCell Needs Review cue (US-06-20-web AC-1, AC-3)', () => {
  it('adds a hidden icon and an sr-only label after the state badge in the row header (AC-1)', () => {
    const header = show('Needs review');

    const label = screen.getByText('Needs review');
    expect(header).toContainElement(label);
    expect(label).toHaveClass('sr-only');
    const icon = header.querySelector('svg');
    expect(icon).toHaveAttribute('aria-hidden', 'true');
    const badge = screen.getByText('Archived');
    expect(badge.compareDocumentPosition(icon as Element) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(header).toHaveTextContent('Needs review');
  });

  it('adds no icon and no label without the prop, as in the Comparison table (AC-3)', () => {
    const header = show();

    expect(header.querySelector('svg')).toBeNull();
    expect(screen.queryByText('Needs review')).toBeNull();
    expect(screen.getByText('Archived')).toBeVisible();
  });
});
