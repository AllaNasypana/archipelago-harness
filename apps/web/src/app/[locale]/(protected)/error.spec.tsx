import { screen, within } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import ProtectedError from './error';

const error = Object.assign(new Error('boom message text'), { digest: 'digest-text-123' });

describe('(protected)/error.tsx', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the page error inside .page-column with both actions (AC-1)', () => {
    const { container } = renderWithI18n(<ProtectedError error={error} retry={vi.fn()} />, 'en');

    const column = container.querySelector('.page-column');
    expect(column).not.toBeNull();
    const scope = within(column as HTMLElement);
    expect(scope.getByRole('heading', { level: 1, name: 'Something went wrong' })).toBeVisible();
    expect(scope.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(scope.getByRole('link', { name: 'Go to Dashboard' })).toBeInTheDocument();
  });

  it('shows neither the message nor the digest and logs nothing (AC-4)', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = renderWithI18n(<ProtectedError error={error} retry={vi.fn()} />, 'en');

    expect(container.textContent).not.toContain('boom message text');
    expect(container.textContent).not.toContain('digest-text-123');
    expect(screen.queryByText(/boom|digest/)).not.toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
  });
});
