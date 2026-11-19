import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { AuthLayout } from '@/components/layout/auth-layout';
import PublicRouteLayout from './layout';

type Props = { children?: ReactNode };

function findElement(node: ReactNode, type: unknown): ReactElement<Props> | undefined {
  if (!isValidElement<Props>(node)) return undefined;
  if (node.type === type) return node;
  for (const child of [node.props.children].flat()) {
    const found = findElement(child, type);
    if (found) return found;
  }
  return undefined;
}

describe('(public) PublicRouteLayout', () => {
  it('composes AuthLayout (logo, EN/УКР toggle, card) around the children (AC-7)', () => {
    const child = <p>child</p>;

    const tree = PublicRouteLayout({ children: child, params: Promise.resolve({ locale: 'en' }) });

    const layout = findElement(tree, AuthLayout);
    expect(layout).toBeDefined();
    expect(layout?.props.children).toBe(child);
  });
});
