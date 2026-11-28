import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { reloadPage } from '@/lib/utils/reload-page';
import { renderWithI18n } from '@/test/render-with-i18n';
import { AppErrorBoundary } from './app-error-boundary';

vi.mock('@/lib/utils/reload-page', () => ({ reloadPage: vi.fn() }));

describe('AppErrorBoundary', () => {
  it('shows the en app error without the shell (AC-3)', () => {
    renderWithI18n(<AppErrorBoundary />, 'en');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("We couldn't load Archipelago. Try again in a moment."),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('link', { name: 'Go to Dashboard' })).not.toBeInTheDocument();
  });

  it('shows the uk app error (AC-3, AC-5)', () => {
    renderWithI18n(<AppErrorBoundary />, 'uk');

    expect(
      screen.getByText('Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.'),
    ).toBeInTheDocument();
  });

  it('reloads the document when Try again is pressed (AC-3)', async () => {
    const user = userEvent.setup();
    renderWithI18n(<AppErrorBoundary />, 'en');

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(reloadPage).toHaveBeenCalledOnce();
  });
});
