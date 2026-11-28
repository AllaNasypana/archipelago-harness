import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import Forbidden from './forbidden';

describe('(protected)/forbidden.tsx', () => {
  it('shows the access denied block inside .page-column (AC-1)', () => {
    const { container } = renderWithI18n(<Forbidden />, 'en');

    const column = container.querySelector('.page-column');
    expect(column).not.toBeNull();
    const scope = within(column as HTMLElement);
    expect(
      scope.getByRole('heading', { level: 1, name: "You don't have access to this page" }),
    ).toBeVisible();
    expect(scope.getByRole('link', { name: 'Go to Dashboard' })).toBeInTheDocument();
  });

  it('shows no Project data and no action on a Project (AC-2)', () => {
    renderWithI18n(<Forbidden />, 'en');

    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });
});
