import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { I18nProvider } from '@/features/i18n';
import { Toaster } from '@/components/ui/toaster';
import { QueryProvider } from '@/providers/query-provider';
import RootLayout from './layout';

vi.mock('next/font/google', () => ({
  Geist: () => ({ variable: 'font-sans' }),
  Geist_Mono: () => ({ variable: 'font-mono' }),
}));

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; [key: string]: unknown };

function renderLayout(locale: string) {
  return RootLayout({ params: Promise.resolve({ locale }), children: <p>child</p> });
}

/** Depth-first search through an element or an array of sibling elements. */
function findElement(node: ReactNode, type: unknown): ReactElement<Props> | undefined {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findElement(child, type);
      if (found) return found;
    }
    return undefined;
  }
  if (!isValidElement<Props>(node)) return undefined;
  if (node.type === type) return node;
  return findElement([node.props.children].flat(), type);
}

describe('[locale] RootLayout', () => {
  it.each([['en'], ['uk']])('renders <html lang="%s"> (AC-1, AC-2)', async (locale) => {
    const html = findElement(await renderLayout(locale), 'html');

    expect(html?.props.lang).toBe(locale);
  });

  it('gives the i18n Provider the uk locale and messages (AC-2)', async () => {
    const provider = findElement(await renderLayout('uk'), I18nProvider);

    expect(provider?.props.locale).toBe('uk');
    expect(provider?.props.messages).toMatchObject({
      home: { workspaceSetup: 'Налаштування робочого простору' },
    });
  });

  it('wraps the children in a QueryProvider inside the i18n Provider (AC-2)', async () => {
    const provider = findElement(await renderLayout('en'), I18nProvider);
    const query = findElement(provider?.props.children, QueryProvider);

    expect(query).toBeDefined();
    expect(findElement(query?.props.children, 'p')).toBeDefined();
  });

  it('mounts one Toaster after the QueryProvider inside the i18n Provider (US-00-05-web AC-4, AC-5)', async () => {
    const provider = findElement(await renderLayout('en'), I18nProvider);
    const children = [provider?.props.children].flat();

    const toasters = children.filter((child) => isValidElement(child) && child.type === Toaster);
    expect(toasters).toHaveLength(1);
    const queryIndex = children.findIndex(
      (child) => isValidElement(child) && child.type === QueryProvider,
    );
    expect(queryIndex).toBeGreaterThanOrEqual(0);
    expect(children.indexOf(toasters[0])).toBeGreaterThan(queryIndex);
  });

  it.each([['fr'], ['EN'], ['favicon.ico']])(
    'calls notFound() for locale %j (AC-7)',
    async (locale) => {
      await expect(renderLayout(locale)).rejects.toThrow('NEXT_NOT_FOUND');
    },
  );
});
