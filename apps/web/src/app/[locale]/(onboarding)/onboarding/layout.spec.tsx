import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { WizardFrame } from '@/features/onboarding';
import WizardLayout from './layout';

type Props = { children?: ReactNode };

describe('wizard layout', () => {
  it('wraps the step in WizardFrame (AC-2)', () => {
    const child = <p>child</p>;

    const tree = WizardLayout({ children: child }) as ReactElement<Props>;

    expect(isValidElement(tree)).toBe(true);
    expect(tree.type).toBe(WizardFrame);
    expect(tree.props.children).toBe(child);
  });
});
