import { isValidElement, type ReactElement, type ReactNode } from 'react';
import ContributionsLayout from './layout';

type Props = { children?: ReactNode; className?: string };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe('contributions layout', () => {
  it('wraps the children in the page column (AC-1)', () => {
    const child = <p>page</p>;

    const tree = ContributionsLayout({ children: child } as never) as ReactElement<Props>;

    expect(tree.type).toBe('div');
    expect(tree.props.className).toBe('page-column');
    expect(collect(tree)).toContain(child);
  });
});
