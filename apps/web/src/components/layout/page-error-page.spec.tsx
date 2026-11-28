import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { startTransition } from 'react';
import { renderWithI18n } from '@/test/render-with-i18n';
import { PageErrorPage } from './page-error-page';

const neverSettles = () =>
  vi.fn(() => {
    startTransition(async () => {
      await new Promise<never>(() => {});
    });
  });

describe('PageErrorPage', () => {
  it('shows the block with both actions and no code in en (AC-1)', () => {
    const { container } = renderWithI18n(<PageErrorPage retry={vi.fn()} />, 'en');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("We couldn't load this page. Try again, or come back in a moment."),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveAttribute(
      'href',
      '/en/dashboard',
    );
    expect(container.querySelector('.numeric')).toBeNull();
    expect(document.title).toBe('Something went wrong · Archipelago');
  });

  it('renders the uk strings and the uk Dashboard link (AC-1, AC-5)', () => {
    renderWithI18n(<PageErrorPage retry={vi.fn()} />, 'uk');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Щось пішло не так' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        'Не вдалося завантажити цю сторінку. Спробуйте ще раз або поверніться за хвилину.',
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Спробувати ще раз' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Перейти до дашборду' })).toHaveAttribute(
      'href',
      '/uk/dashboard',
    );
  });

  it('tabs from Try again to Go to Dashboard (AC-5)', async () => {
    const user = userEvent.setup();
    renderWithI18n(<PageErrorPage retry={vi.fn()} />, 'en');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Try again' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toHaveFocus();
  });

  it('is idle with the refresh icon and no busy state (AC-2)', () => {
    const { container } = renderWithI18n(<PageErrorPage retry={vi.fn()} />, 'en');

    const button = screen.getByRole('button', { name: 'Try again' });
    expect(button).not.toHaveAttribute('aria-busy');
    expect(container.querySelector('.lucide-refresh-cw')).not.toBeNull();
  });

  it('shows the pending state while retrying and keeps focus (AC-2)', async () => {
    const user = userEvent.setup();
    const retry = neverSettles();
    const { container } = renderWithI18n(<PageErrorPage retry={retry} />, 'en');

    await user.click(screen.getByRole('button', { name: /Try again/ }));

    const button = screen.getByRole('button', { name: /Try again/ });
    expect(button).toHaveAttribute('aria-busy', 'true');
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveFocus();
    expect(container.querySelector('.lucide-refresh-cw')).toBeNull();
    expect(retry).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Go to Dashboard' })).toBeEnabled();
  });

  it('ignores a second click and Enter while retrying (AC-2)', async () => {
    const user = userEvent.setup();
    const retry = neverSettles();
    renderWithI18n(<PageErrorPage retry={retry} />, 'en');

    await user.click(screen.getByRole('button', { name: /Try again/ }));
    await user.click(screen.getByRole('button', { name: /Try again/ }));
    await user.keyboard('{Enter}');

    expect(retry).toHaveBeenCalledOnce();
  });
});
