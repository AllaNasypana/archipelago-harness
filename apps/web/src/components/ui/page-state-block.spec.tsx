import { render, screen } from '@testing-library/react';
import { SearchX } from 'lucide-react';
import { PageStateBlock } from './page-state-block';

function renderBlock(props: Partial<Parameters<typeof PageStateBlock>[0]> = {}) {
  return render(
    <PageStateBlock
      icon={SearchX}
      tone="bg-muted text-muted-foreground"
      code="404"
      title="Page not found"
      text="It is gone."
      actions={<button type="button">Go home</button>}
      {...props}
    />,
  );
}

describe('PageStateBlock', () => {
  it('renders the title as the one h1 with tabindex -1 (AC-5)', () => {
    renderBlock();

    const heading = screen.getByRole('heading', { level: 1, name: 'Page not found' });
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(screen.getAllByRole('heading')).toHaveLength(1);
  });

  it('renders the code and the sentence as text (AC-5)', () => {
    renderBlock();

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('It is gone.')).toBeInTheDocument();
  });

  it('hides the icon from assistive tech (AC-5)', () => {
    const { container } = renderBlock();

    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has a card surface by default and none when bare (AC-5)', () => {
    const { container, unmount } = renderBlock();
    expect(container.firstElementChild).toHaveClass('card');
    unmount();

    const bare = renderBlock({ bare: true });
    expect(bare.container.querySelector('.card')).toBeNull();
  });

  it('renders no code line when code is omitted (AC-5)', () => {
    renderBlock({ code: undefined });

    expect(screen.queryByText('404')).toBeNull();
  });

  it('wraps the actions in a container that sizes them full width below sm (AC-5)', () => {
    renderBlock();

    const wrapper = screen.getByRole('button', { name: 'Go home' }).parentElement;
    expect(wrapper).toHaveClass('*:w-full', 'sm:*:w-auto');
  });

  it('renders no actions wrapper without actions (AC-5)', () => {
    renderBlock({ actions: undefined });

    expect(screen.queryByRole('button')).toBeNull();
  });

  it('uses the shared state-block class and page-subtitle for the sentence (AC-5)', () => {
    const { container } = renderBlock();

    expect(container.firstElementChild).toHaveClass('state-block', 'card');
    expect(screen.getByText('It is gone.')).toHaveClass('page-subtitle', 'max-w-sm');
  });

  it('keeps the state-block class and drops the card when bare (AC-5)', () => {
    const { container } = renderBlock({ bare: true });

    expect(container.firstElementChild).toHaveClass('state-block');
    expect(container.firstElementChild).not.toHaveClass('card');
  });
});
