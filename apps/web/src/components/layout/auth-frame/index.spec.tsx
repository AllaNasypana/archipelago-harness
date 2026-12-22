import { render, screen } from '@testing-library/react';
import { AuthFrame } from './index';

function renderFrame(toggle?: React.ReactNode) {
  return render(
    <AuthFrame logo={<span>the logo</span>} toggle={toggle}>
      <p>page content</p>
    </AuthFrame>,
  );
}

describe('AuthFrame wide frame (US-06-13-web AC-2)', () => {
  function renderWide(headerAction?: React.ReactNode) {
    return render(
      <AuthFrame
        isWide
        logo={<span>the logo</span>}
        toggle={<button type="button">toggle</button>}
        headerAction={headerAction}
      >
        <p>page content</p>
      </AuthFrame>,
    );
  }

  it('widens the toggle row and main to max-w-2xl (AC-2)', () => {
    renderWide();

    expect(screen.getByRole('main')).toHaveClass('max-w-2xl');
    expect(screen.getByRole('main')).not.toHaveClass('max-w-md');
    expect(screen.getByRole('button', { name: 'toggle' }).parentElement).toHaveClass('max-w-2xl');
  });

  it('puts headerAction after the logo, inside the card (AC-2)', () => {
    renderWide(<button type="button">skip</button>);

    const action = screen.getByRole('button', { name: 'skip' });
    const logo = screen.getByText('the logo');
    expect(action.closest('.card')).toContainElement(logo);
    expect(logo.compareDocumentPosition(action) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(action.compareDocumentPosition(screen.getByText('page content'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});

describe('AuthFrame', () => {
  it('renders no toggle row when toggle is omitted (AC-3)', () => {
    const { container } = renderFrame();

    expect(container.querySelector('.justify-end')).toBeNull();
  });

  it('renders the toggle before main when given (AC-3)', () => {
    renderFrame(<button type="button">toggle</button>);

    const toggle = screen.getByRole('button', { name: 'toggle' });
    expect(
      toggle.compareDocumentPosition(screen.getByRole('main')) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('puts the logo first and the children in one card inside one main (AC-3)', () => {
    renderFrame();

    expect(screen.getAllByRole('main')).toHaveLength(1);
    const logo = screen.getByText('the logo');
    const children = screen.getByText('page content');
    const card = children.closest('.card');
    expect(card).not.toBeNull();
    expect(card).toContainElement(logo);
    expect(screen.getByRole('main')).toContainElement(card as HTMLElement);
    expect(logo.compareDocumentPosition(children) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('is fluid: w-full, max-w-md, px-4 (AC-5)', () => {
    const { container } = renderFrame();

    expect(screen.getByRole('main')).toHaveClass('w-full', 'max-w-md');
    expect(container.firstElementChild).toHaveClass('px-4');
  });
});
