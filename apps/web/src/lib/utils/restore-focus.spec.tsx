import { render, screen } from '@testing-library/react';
import { restoreFocus } from './restore-focus';

function renderPage() {
  render(
    <>
      <main>
        <h1 tabIndex={-1}>Title</h1>
        <button type="button">Origin</button>
        <button type="button" disabled>
          Disabled
        </button>
      </main>
    </>,
  );
}

describe('restoreFocus', () => {
  it('focuses the origin when it is connected and focusable (AC-2)', () => {
    renderPage();
    const origin = screen.getByRole('button', { name: 'Origin' });

    restoreFocus(origin);

    expect(origin).toHaveFocus();
  });

  it('focuses the page title when the origin was removed (AC-2)', () => {
    renderPage();
    const origin = screen.getByRole('button', { name: 'Origin' });
    origin.remove();

    restoreFocus(origin);

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it.each([
    ['null', () => null],
    ['the body', () => document.body],
  ])('focuses the page title for %s (AC-2)', (_name, origin) => {
    renderPage();

    restoreFocus(origin());

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });

  it('focuses the page title when the origin is disabled (AC-2)', () => {
    renderPage();

    restoreFocus(screen.getByRole('button', { name: 'Disabled' }));

    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
  });
});
