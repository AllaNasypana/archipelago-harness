import { isValidElement, type ReactElement, type ReactNode } from 'react';
import TermsPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; className?: string };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe('terms page (AC-7)', () => {
  it.each([
    ['en', 'Terms of Service', 'This document is being prepared.'],
    ['uk', 'Умови використання', 'Цей документ готується.'],
  ])('renders the h1 and the in-preparation line in %s (AC-7)', async (locale, heading, line) => {
    const elements = collect(await TermsPage(params(locale)));

    const title = elements.find((element) => element.type === 'h1');
    expect(text(title)).toBe(heading);
    expect(title?.props.className).toBe('page-title');
    expect(elements.filter((element) => element.type === 'p').map(text)).toEqual([line]);
  });

  it.each([
    ['en', 'Terms of Service · Archipelago'],
    ['uk', 'Умови використання · Archipelago'],
  ])('sets the tab title in %s (AC-7)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-7)', async () => {
    await expect(TermsPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
