import { render, screen } from '@testing-library/react';
import { ContributionFilterGrid } from './contribution-filter-grid';

const slot = (name: string) => <span data-testid={name}>{name}</span>;
const renderGrid = (clear = false) =>
  render(
    <ContributionFilterGrid
      from={slot('from')}
      to={slot('to')}
      project={slot('project')}
      goal={slot('goal')}
      clear={clear ? slot('clear') : undefined}
    />,
  );

describe('ContributionFilterGrid class contract (AC-7g, NFR-006)', () => {
  it('is a two-column grid below sm and a wrapping row from sm (AC-7g)', () => {
    const { container } = renderGrid();

    expect(container.firstElementChild).toHaveClass(
      'grid',
      'grid-cols-2',
      'gap-2',
      'sm:flex',
      'sm:flex-wrap',
      'sm:items-end',
    );
  });

  it('puts the slots in tab order, From, To, Project, Goal, Clear (AC-7g)', () => {
    renderGrid(true);

    const order = screen.getAllByTestId(/.*/).map((el) => el.dataset.testid);
    expect(order).toEqual(['from', 'to', 'project', 'goal', 'clear']);
  });

  it.each([
    ['from', 'sm:w-44'],
    ['to', 'sm:w-44'],
    ['project', 'sm:w-52'],
    ['goal', 'sm:w-56'],
  ])('gives the %s cell full width below sm and %s from sm (AC-7g)', (name, width) => {
    renderGrid();

    expect(screen.getByTestId(name).parentElement).toHaveClass(
      'flex',
      'flex-col',
      'gap-1',
      'col-span-2',
      width,
    );
  });

  it('gives Clear a full-width cell when it is passed (AC-7g)', () => {
    renderGrid(true);

    expect(screen.getByTestId('clear').parentElement).toHaveClass('col-span-2');
  });

  it('renders no Clear cell when none is passed (AC-7g)', () => {
    renderGrid(false);

    expect(screen.queryByTestId('clear')).toBeNull();
  });
});
