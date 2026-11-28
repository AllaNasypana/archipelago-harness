import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import LocaleError from './error';

vi.mock('@/lib/utils/reload-page', () => ({ reloadPage: vi.fn() }));

const error = Object.assign(new Error('boom message text'), { digest: 'digest-text-123' });

describe('[locale]/error.tsx', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the uk app error with one button and no Dashboard link (AC-3)', () => {
    renderWithI18n(<LocaleError error={error} retry={vi.fn()} />, 'uk');

    expect(
      screen.getByText('Не вдалося завантажити Archipelago. Спробуйте ще раз за хвилину.'),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('shows neither the message nor the digest and logs nothing (AC-4)', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderWithI18n(<LocaleError error={error} retry={vi.fn()} />, 'en');

    expect(container.textContent).not.toContain('boom message text');
    expect(container.textContent).not.toContain('digest-text-123');
    expect(consoleError).not.toHaveBeenCalled();
  });
});
