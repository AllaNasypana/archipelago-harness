import { render, screen } from '@testing-library/react';
import { Target } from 'lucide-react';
import { WelcomeFeature } from './welcome-feature';

function renderFeature() {
  return render(
    <ul>
      <WelcomeFeature icon={Target} title="Set goals" description="Break ambitions into steps." />
    </ul>,
  );
}

describe('WelcomeFeature', () => {
  it('renders a list item with the title and the description (AC-1)', () => {
    renderFeature();

    const item = screen.getByRole('listitem');
    expect(item).toHaveTextContent('Set goals');
    expect(item).toHaveTextContent('Break ambitions into steps.');
  });

  it('hides the decorative icon from assistive technology (AC-6)', () => {
    const { container } = renderFeature();

    const icons = container.querySelectorAll('svg');
    expect(icons).toHaveLength(1);
    expect(icons[0]).toHaveAttribute('aria-hidden', 'true');
    expect(icons[0]).toHaveClass('size-5');
  });

  it('puts the icon on the soft primary tile (AC-1, AC-6)', () => {
    const { container } = renderFeature();

    const tile = container.querySelector('svg')?.parentElement;
    expect(tile).toHaveClass('size-10', 'rounded-md', 'bg-primary-soft', 'text-primary');
  });
});
