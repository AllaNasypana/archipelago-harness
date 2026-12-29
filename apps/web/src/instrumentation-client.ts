import { noteNavigationStart } from '@/lib/utils/dashboard-save-store';

/** Next.js calls this at the press, before the page of the navigation is asked for. */
export function onRouterTransitionStart(
  url: string,
  navigationType: 'push' | 'replace' | 'traverse',
): void {
  noteNavigationStart(navigationType);
}
