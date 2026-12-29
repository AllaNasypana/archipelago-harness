import { focusPageTitle } from '@/lib/utils/focus-page-title';

/** A ref callback: a node removed while it holds the focus leaves it to the page title. */
export function focusTitleWhenGone(node: HTMLElement | null): () => void {
  // The cleanup runs while the node is still in the document.
  return () => {
    if (node?.contains(document.activeElement)) focusPageTitle();
  };
}
