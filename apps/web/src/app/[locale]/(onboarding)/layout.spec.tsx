import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthLayout } from '@/components/layout/auth-layout';
import { SignedOutListener } from '@/features/auth';
import OnboardingLayout from './layout';

vi.mock('@/features/auth', () => ({ SignedOutListener: () => null }));

type Props = { children?: ReactNode; [key: string]: unknown };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe('(onboarding) layout', () => {
  it('wraps no AuthLayout: each branch brings its own frame (AC-1, AC-2)', () => {
    const tree = OnboardingLayout({
      children: <p>child</p>,
      params: Promise.resolve({ locale: 'en' }),
    });

    expect(collect(tree).filter((node) => node.type === AuthLayout)).toHaveLength(0);
  });

  it('puts SignedOutListener before the page child (AC-6)', () => {
    const child = <p>child</p>;

    const tree = OnboardingLayout({ children: child, params: Promise.resolve({ locale: 'en' }) });

    const nodes = collect(tree);
    const listener = nodes.findIndex((node) => node.type === SignedOutListener);
    expect(listener).toBeGreaterThanOrEqual(0);
    expect(nodes.indexOf(child as ReactElement<Props>)).toBeGreaterThan(listener);
  });
});
