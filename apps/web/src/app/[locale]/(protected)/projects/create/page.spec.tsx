import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { PageHeader } from '@/components/ui/page-header';
import { CreateProjectForm } from '@/features/projects';
import CreateProjectPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));

type Props = { children?: ReactNode; className?: string } & Record<string, unknown>;

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });
const CARD = 'card w-full max-w-3xl p-6 sm:p-8';

describe('create project page', () => {
  it.each([
    ['en', 'Projects'],
    ['uk', 'Проєкти'],
  ])('renders one header with the back link to Projects in %s (AC-2)', async (locale, back) => {
    const headers = collect(await CreateProjectPage(params(locale))).filter(
      (element) => element.type === PageHeader,
    );

    expect(headers).toHaveLength(1);
    expect(headers[0]?.props).toMatchObject({
      backLabel: back,
      backHref: `/${locale}/projects`,
    });
    expect(typeof headers[0]?.props.title).toBe('string');
    expect(typeof headers[0]?.props.subtitle).toBe('string');
  });

  it('wraps the form in the card after the header, and the page adds no column (AC-1, AC-2)', async () => {
    const elements = collect(await CreateProjectPage(params('en')));

    const card = elements.find((element) => element.props.className === CARD);
    expect(card).toBeDefined();
    expect(
      collect(card?.props.children).some((element) => element.type === CreateProjectForm),
    ).toBe(true);
    const types = elements.map((element) => element.type);
    expect(types.indexOf(PageHeader)).toBeGreaterThanOrEqual(0);
    expect(elements.indexOf(card!)).toBeGreaterThan(types.indexOf(PageHeader));
    expect(elements.some((element) => element.props.className?.includes('max-w-6xl'))).toBe(false);
  });

  it('has no inline h1: the header owns the title (AC-2)', async () => {
    const elements = collect(await CreateProjectPage(params('en')));

    expect(elements.some((element) => element.type === 'h1')).toBe(false);
  });

  it.each(['en', 'uk'])('keeps the tab title in %s (AC-4)', async (locale) => {
    const meta = await generateMetadata(params(locale));

    expect(meta.title).toMatch(/ · Archipelago$/);
  });

  it('calls notFound() for an unknown locale (AC-4)', async () => {
    await expect(CreateProjectPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
