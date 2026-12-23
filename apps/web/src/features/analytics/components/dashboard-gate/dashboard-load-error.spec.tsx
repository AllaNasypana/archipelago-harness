import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { TestProviders } from '@/test/render-with-i18n';
import { DashboardLoadError } from './dashboard-load-error';

const refresh = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

let finishRefresh: () => Promise<void>;

beforeEach(() => {
  // A refresh that stays pending until the test ends it.
  refresh.mockReset().mockImplementation(() => {
    const pending = Promise.withResolvers<void>();
    finishRefresh = () => act(async () => pending.resolve());
    return pending.promise;
  });
});

function Page({ hasError }: { hasError: boolean }) {
  return (
    <>
      <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
        Title
      </h1>
      <button type="button">Elsewhere</button>
      {hasError ? <DashboardLoadError /> : null}
    </>
  );
}

const renderPage = () => render(<Page hasError />, { wrapper: TestProviders });
const retryButton = () => screen.getByRole('button', { name: /Try again/ });

describe('DashboardLoadError Try again (AC-6)', () => {
  it('reads the page again once, busy and keeping the focus while pending (AC-6)', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(retryButton());

    expect(refresh).toHaveBeenCalledTimes(1);
    expect(retryButton()).toHaveAttribute('aria-busy', 'true');
    expect(retryButton()).toHaveAttribute('aria-disabled', 'true');
    expect(retryButton()).toHaveFocus();
    await user.click(retryButton());
    await user.keyboard('{Enter}');
    expect(refresh).toHaveBeenCalledTimes(1);
    await finishRefresh();
  });

  it('keeps the focus and accepts another press after a failure (AC-6)', async () => {
    const user = userEvent.setup();
    renderPage();
    await user.click(retryButton());

    await finishRefresh();

    expect(retryButton()).not.toHaveAttribute('aria-busy');
    expect(retryButton()).toHaveFocus();
    await user.click(retryButton());
    expect(refresh).toHaveBeenCalledTimes(2);
    await finishRefresh();
  });

  it('moves the focus to the page title when the cards replace it (AC-6)', async () => {
    const { rerender } = renderPage();
    retryButton().focus();

    rerender(<Page hasError={false} />);

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('leaves a focus that moved elsewhere (AC-6)', () => {
    const { rerender } = renderPage();
    retryButton().focus();
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    elsewhere.focus();

    rerender(<Page hasError={false} />);

    expect(elsewhere).toHaveFocus();
    expect(screen.queryByRole('button', { name: /Try again/ })).toBeNull();
  });
});
