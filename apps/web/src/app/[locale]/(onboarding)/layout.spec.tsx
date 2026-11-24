import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthLayout } from '@/components/layout/auth-layout';
import { SignedOutListener } from '@/features/auth';
import OnboardingLayout, { instant } from './layout';

vi.mock('@/features/auth', () => ({ SignedOutListener: () => null }));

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
  it('composes AuthLayout around the listener and the children (AC-1, AC-6)', () => {
    const child = <p>child</p>;

    const tree = OnboardingLayout({ children: child, params: Promise.resolve({ locale: 'en' }) });

    const layout = findElement(tree, AuthLayout);
    expect(layout).toBeDefined();
    const children = [layout?.props.children].flat() as ReactElement<Props>[];
    expect(children.some((node) => node.type === SignedOutListener)).toBe(true);
    expect(children).toContain(child);
  });

  it('puts SignedOutListener before the page child (AC-6)', () => {
    const child = <p>child</p>;

    const tree = OnboardingLayout({ children: child, params: Promise.resolve({ locale: 'en' }) });

    const children = [
      findElement(tree, AuthLayout)?.props.children,
    ].flat() as ReactElement<Props>[];
    const listener = children.findIndex((node) => node.type === SignedOutListener);
    expect(listener).toBeGreaterThanOrEqual(0);
    expect(children.indexOf(child)).toBeGreaterThan(listener);
  });

  it('opts out of the static shell like (protected), so requireAccount can read the cookie (AC-1, AC-5)', () => {
    expect(instant).toBe(false);
  });
});
