import { render, screen } from '@testing-library/react';
import { isValidElement, Suspense, type ReactElement, type ReactNode } from 'react';
import { SessionGate } from '@/features/auth';
import { FirstProjectStep, WizardProgress } from '@/features/onboarding';
import FirstProjectPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth', () => ({ SessionGate: () => null }));
vi.mock('@/features/onboarding', () => ({
  WizardProgress: ({ step }: { step: number }) => <div data-testid="progress">{step}</div>,
  FirstProjectStep: () => <div data-testid="step" />,
}));

const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

const TEXTS = {
  en: {
    title: 'Create your first project · Archipelago',
    heading: 'Create your first project',
    subtitle:
      'A project is a bigger area of your focus, like a professional, personal or learning initiative.',
  },
  uk: {
    title: 'Створіть свій перший проєкт · Archipelago',
    heading: 'Створіть свій перший проєкт',
    subtitle:
      'Проєкт — це більша сфера вашого фокусу: професійна, особиста чи навчальна ініціатива.',
  },
} as const;

type Props = { children?: ReactNode; fallback?: ReactNode };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

describe.each(['en', 'uk'] as const)('first project step page in %s (US-06-13-web)', (locale) => {
  const t = TEXTS[locale];

  it('renders one h1 and the subtitle, then the indicator at step 1 and the step (AC-2, AC-6)', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    render(await FirstProjectPage(params(locale)));

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1, name: t.heading })).toHaveClass('page-title');
    expect(screen.getByText(t.subtitle)).toHaveClass('page-subtitle');
    expect(screen.getByTestId('progress')).toHaveTextContent('1');
    expect(screen.getByTestId('step')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('puts the indicator before the heading and the heading before the step (AC-2)', async () => {
    render(await FirstProjectPage(params(locale)));

    const follows = (a: HTMLElement, b: HTMLElement) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING;
    const heading = screen.getByRole('heading', { level: 1 });
    expect(follows(screen.getByTestId('progress'), heading)).toBeTruthy();
    expect(follows(heading, screen.getByTestId('step'))).toBeTruthy();
  });

  it('wraps SessionGate with the locale in Suspense with a null fallback (AC-6)', async () => {
    const elements = collect(await FirstProjectPage(params(locale)));

    const boundaries = elements.filter((element) => element.type === Suspense);
    expect(boundaries).toHaveLength(1);
    expect(boundaries[0]?.props.fallback).toBeNull();
    const gates = collect(boundaries[0]?.props.children).filter(
      (element) => element.type === SessionGate,
    );
    expect(gates).toHaveLength(1);
    expect(gates[0]?.props).toEqual({ locale });
    expect(elements.find((element) => element.type === WizardProgress)?.props).toEqual({ step: 1 });
    expect(elements.some((element) => element.type === FirstProjectStep)).toBe(true);
  });

  it('sets the tab title (AC-2)', async () => {
    expect(await generateMetadata(params(locale))).toEqual({ title: t.title });
  });
});

describe('first project step page locale', () => {
  it('calls notFound() for an unknown locale (AC-2)', async () => {
    await expect(FirstProjectPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });
});
