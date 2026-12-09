import { screen } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { renderWithI18n } from '@/test/render-with-i18n';
import { ContributionTableFrame } from './contribution-table-frame';

const COLUMNS = {
  date: 'Date',
  goal: 'Goal',
  project: 'Project',
  duration: 'Duration',
  note: 'Note',
  actions: 'Actions',
};

const frame = (busy?: boolean) =>
  renderWithI18n(
    <>
      <h1 id={PAGE_TITLE_ID}>Contributions</h1>
      <ContributionTableFrame columns={COLUMNS} busy={busy}>
        <tr>
          <td>row</td>
        </tr>
      </ContributionTableFrame>
    </>,
  );

describe('ContributionTableFrame', () => {
  it('is a table named by the page title with the six column headers in order (AC-1)', () => {
    const { container } = frame();

    expect(screen.getByRole('table', { name: 'Contributions' })).toHaveAttribute(
      'aria-labelledby',
      PAGE_TITLE_ID,
    );
    expect(screen.getAllByRole('columnheader').map((th) => th.textContent)).toEqual(
      Object.values(COLUMNS),
    );
    for (const th of screen.getAllByRole('columnheader')) {
      expect(th).toHaveAttribute('scope', 'col');
    }
    expect(container.querySelector('.card.data-table-card table.data-table')).not.toBeNull();
    expect(container.querySelector('thead tr')).toHaveClass('data-table-head');
  });

  it('hides Date and Duration below sm, Project below lg, Note below xl (AC-6)', () => {
    frame();

    const [date, goal, project, duration, note, actions] = screen.getAllByRole('columnheader');
    expect(date).toHaveClass('hidden', 'sm:table-cell');
    expect(duration).toHaveClass('hidden', 'sm:table-cell');
    expect(project).toHaveClass('hidden', 'lg:table-cell');
    expect(note).toHaveClass('hidden', 'xl:table-cell');
    expect(goal).not.toHaveClass('hidden');
    expect(actions).not.toHaveClass('hidden');
  });

  it('is busy only when asked (AC-3)', () => {
    const busy = frame(true);
    expect(busy.container.querySelector('[aria-busy="true"]')).not.toBeNull();
    busy.unmount();

    const idle = frame();
    expect(idle.container.querySelector('[aria-busy]')).toBeNull();
  });
});
