import { render, screen } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { SessionGate } from '@/features/auth';
import { FirstProjectStepGate, WizardFormFallback, WizardProgress } from '@/features/onboarding';
import FirstProjectPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ SessionGate: () => null }));
vi.mock('@/features/onboarding', async () => ({
  WizardProgress: ({ step }: { step: number }) => <div data-testid="progress">{step}</div>,
  FirstProjectStepGate: () => <div data-testid="gate" />,
  WizardFormFallback: () => <div data-testid="fallback" />,
  firstProjectTitle: (await import('@/features/onboarding/utils/first-project-title'))
    .firstProjectTitle,
}));

const create = { project: undefined };
const props = (locale: string, searchParams: Promise<unknown> = Promise.resolve(create)) =>
  ({ params: Promise.resolve({ locale }), searchParams }) as Parameters<typeof FirstProjectPage>[0];

const TITLES = {
  en: {
    create: 'Create your first project · Archipelago',
    review: 'Review your first project · Archipelago',
  },
  uk: {
    create: 'Створіть свій перший проєкт · Archipelago',
    review: 'Перегляньте свій перший проєкт · Archipelago',
  },
} as const;

type Props = { children?: ReactNode; fallback?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe.each(['en', 'uk'] as const)(
  'first project step page in %s (US-06-14-web AC-4)',
  (locale) => {
    it('renders the indicator at step 1 and the gate, with no heading of its own (AC-4)', async () => {
      render(await FirstProjectPage(props(locale)));

      expect(screen.queryAllByRole('heading')).toHaveLength(0);
      expect(screen.getByTestId('progress')).toHaveTextContent('1');
      expect(screen.getByTestId('gate')).toBeInTheDocument();
    });

    it('wraps the gate in Suspense with WizardFormFallback and SessionGate in its own (AC-4, AC-7)', async () => {
      const elements = collect(await FirstProjectPage(props(locale)));

      const boundaries = elements.filter((element) => element.type === Suspense);
      expect(boundaries).toHaveLength(2);
      const ofGate = boundaries.find((b) =>
        collect(b.props.children).some((element) => element.type === FirstProjectStepGate),
      );
      expect((ofGate?.props.fallback as ReactElement).type).toBe(WizardFormFallback);
      const gate = collect(ofGate?.props.children).find(
        (element) => element.type === FirstProjectStepGate,
      );
      expect(gate?.props).toMatchObject({ locale });
      const ofSession = boundaries.find((b) =>
        collect(b.props.children).some((element) => element.type === SessionGate),
      );
      expect(ofSession?.props.fallback).toBeNull();
      expect(elements.at(-1)?.type).toBe(SessionGate);
      expect(elements.find((element) => element.type === WizardProgress)?.props).toEqual({
        step: 1,
      });
    });

    it('resolves while the query never settles: the page does not await it (AC-4)', async () => {
      const settled = await Promise.race([
        FirstProjectPage(props(locale, new Promise(() => {}))).then(() => true),
        new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 50)),
      ]);

      expect(settled).toBe(true);
    });

    it('titles the tab by the query: review for an id, create otherwise (AC-4)', async () => {
      expect(await generateMetadata(props(locale, Promise.resolve({ project: 'p-1' })))).toEqual({
        title: TITLES[locale].review,
      });
      expect(await generateMetadata(props(locale))).toEqual({ title: TITLES[locale].create });
    });
  },
);

describe('first project step page locale', () => {
  it('calls notFound() for an unknown locale (AC-4)', async () => {
    await expect(FirstProjectPage(props('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
