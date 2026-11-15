import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthLayout } from '@/components/layout/auth-layout';
import OnboardingLayout, { instant } from './layout';

type Props = { children?: ReactNode; [key: string]: unknown };

function findElement(node: ReactNode, type: unknown): ReactElement<Props> | undefined {
  if (!isValidElement<Props>(node)) return undefined;
  if (node.type === type) return node;
  for (const child of [node.props.children].flat()) {
    const found = findElement(child, type);
    if (found) return found;
  }
  return undefined;
}

describe('(onboarding) layout', () => {
  it('composes AuthLayout around the children (AC-1)', () => {
    const child = <p>child</p>;

    const tree = OnboardingLayout({ children: child, params: Promise.resolve({ locale: 'en' }) });

    const layout = findElement(tree, AuthLayout);
    expect(layout).toBeDefined();
    expect(layout?.props.children).toBe(child);
  });

  it('opts out of the static shell like (protected), so requireAccount can read the cookie (AC-1, AC-5)', () => {
    expect(instant).toBe(false);
  });
});
