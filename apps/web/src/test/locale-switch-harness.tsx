import { act } from '@testing-library/react';
import { Activity, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { isLocale, LocaleMenu, LocaleToggle, type Locale } from '@/features/i18n';
import { TestProviders } from './render-with-i18n';

type SwitchState = { current: Locale; visited: Locale[] };

let setSwitchState: ((update: (state: SwitchState) => SwitchState) => void) | null = null;

/** The router's push, as the harness sees it: shows the tree of the pushed path's locale. */
export function pushToLocale(path: string): void {
  const locale = path.split('/')[1];
  if (!isLocale(locale)) throw new Error(`No locale in the pushed path: ${path}`);
  act(() =>
    setSwitchState?.((state) => ({
      current: locale,
      visited: state.visited.includes(locale) ? state.visited : [...state.visited, locale],
    })),
  );
}

const isInHiddenTree = (element: Element) => element.closest('[style*="display: none"]') !== null;

/**
 * A locale switch as the `[locale]` layout does it: a fresh tree per locale, the old one kept
 * hidden by `<Activity>`. A hidden element cannot hold or take the focus, as in a browser.
 */
export function LocaleSwitchHarness({
  initialLocale = 'en',
  children,
}: {
  initialLocale?: Locale;
  children?: ReactNode;
}) {
  const [{ current, visited }, setState] = useState<SwitchState>({
    current: initialLocale,
    visited: [initialLocale],
  });

  useEffect(() => {
    setSwitchState = setState;
    const focus = HTMLElement.prototype.focus;
    const spy = vi.spyOn(HTMLElement.prototype, 'focus').mockImplementation(function (
      this: HTMLElement,
      ...args
    ) {
      if (!isInHiddenTree(this)) focus.apply(this, args);
    });
    return () => {
      setSwitchState = null;
      spy.mockRestore();
    };
  }, []);

  useLayoutEffect(() => {
    if (document.activeElement && isInHiddenTree(document.activeElement)) {
      (document.activeElement as HTMLElement).blur();
    }
  }, [current]);

  return visited.map((locale) => (
    <Activity key={locale} mode={locale === current ? 'visible' : 'hidden'}>
      <TestProviders locale={locale}>
        <header>
          <LocaleToggle />
          <LocaleMenu />
        </header>
        {children}
      </TestProviders>
    </Activity>
  ));
}
