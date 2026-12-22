import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthLayout } from '@/components/layout/auth-layout';
import WelcomeLayout from './layout';

type Props = { children?: ReactNode };

describe('welcome layout', () => {
  it('wraps the page in AuthLayout (AC-1)', () => {
    const child = <p>child</p>;

    const tree = WelcomeLayout({ children: child }) as ReactElement<Props>;

    expect(isValidElement(tree)).toBe(true);
    expect(tree.type).toBe(AuthLayout);
    expect(tree.props.children).toBe(child);
  });
});
