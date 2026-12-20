import { render, screen } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { FirstGoalStepGate, WizardFormFallback, WizardProgress } from '@/features/onboarding';
import FirstGoalPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/onboarding', () => ({
  WizardProgress: ({ step }: { step: number }) => <div data-testid="progress">{step}</div>,
  FirstGoalStepGate: () => <div data-testid="gate" />,
  WizardFormFallback: () => <div data-testid="fallback" />,
}));

const query = { project: 'p-1', goal: 'g-1' };
const props = (locale: string, searchParams: Promise<unknown> = Promise.resolve(query)) =>
  ({ params: Promise.resolve({ locale }), searchParams }) as Parameters<typeof FirstGoalPage>[0];

const TEXTS = {
  en: {
    title: 'Set your first goal · Archipelago',
    heading: 'Set your first goal',
    subtitle: 'A goal gives your project a clear direction and a measurable outcome.',
  },
  uk: {
    title: 'Поставте свою першу ціль · Archipelago',
    heading: 'Поставте свою першу ціль',
    subtitle: 'Ціль дає проєкту чіткий напрям і вимірюваний результат.',
  },
} as const;

type Props = { children?: ReactNode; fallback?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe.each(['en', 'uk'] as const)('first goal step page in %s (US-06-14-web AC-1)', (locale) => {
  const t = TEXTS[locale];

  it('renders one h1 and the subtitle between the indicator at step 2 and the gate (AC-1)', async () => {
    render(await FirstGoalPage(props(locale)));

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: t.heading })).toHaveClass('page-title');
    expect(screen.getByText(t.subtitle)).toHaveClass('page-subtitle');
    expect(screen.getByTestId('progress')).toHaveTextContent('2');
    const follows = (a: HTMLElement, b: HTMLElement) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
    const heading = screen.getByRole('heading', { level: 1 });
    expect(follows(screen.getByTestId('progress'), heading)).toBeTruthy();
    expect(follows(heading, screen.getByTestId('gate'))).toBeTruthy();
  });

  it('wraps the gate in Suspense with WizardFormFallback and passes the locale and the query on (AC-1)', async () => {
    const elements = collect(await FirstGoalPage(props(locale)));

    const boundaries = elements.filter((element) => element.type === Suspense);
    expect(boundaries).toHaveLength(1);
    expect(isValidElement(boundaries[0]?.props.fallback)).toBe(true);
    expect((boundaries[0]?.props.fallback as ReactElement).type).toBe(WizardFormFallback);
    const gates = collect(boundaries[0]?.props.children).filter(
      (element) => element.type === FirstGoalStepGate,
    );
    expect(gates).toHaveLength(1);
    expect(gates[0]?.props).toMatchObject({ locale });
    await expect(
      (gates[0]?.props as { searchParams: Promise<unknown> }).searchParams,
    ).resolves.toEqual(query);
    expect(elements.find((element) => element.type === WizardProgress)?.props).toEqual({ step: 2 });
  });

  it('resolves while the query never settles: the page does not await it (AC-1)', async () => {
    const settled = await Promise.race([
      FirstGoalPage(props(locale, new Promise(() => {}))).then(() => true),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
    ]);

    expect(settled).toBe(true);
  });

  it('sets the tab title without reading the query (AC-1)', async () => {
    expect(await generateMetadata(props(locale, new Promise(() => {})))).toEqual({
      title: t.title,
    });
  });
});

describe('first goal step page locale', () => {
  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(FirstGoalPage(props('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
