import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { SignInForm } from '@/features/auth/components/sign-in-form';
import LoginPage, { generateMetadata } from './page';

vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('NEXT_NOT_FOUND');
  },
}));
vi.mock('@/features/auth/components/sign-in-form', () => ({ SignInForm: () => null }));

type Props = { children?: ReactNode; className?: string };

function collect(node: ReactNode, found: ReactElement<Props>[] = []): ReactElement<Props>[] {
  if (!isValidElement<Props>(node)) return found;
  found.push(node);
  for (const child of [node.props.children].flat()) collect(child, found);
  return found;
}

const text = (element?: ReactElement<Props>) => [element?.props.children].flat().join('');
const params = (locale: string) => ({ params: Promise.resolve({ locale }) });

describe('login page', () => {
  it.each([
    ['en', 'Sign In', 'Welcome back to Archipelago.'],
    ['uk', 'Вхід', 'З поверненням до Archipelago.'],
  ])(
    'renders the h1 and subtitle in %s and the SignInForm (AC-1)',
    async (locale, heading, subtitle) => {
      const elements = collect(await LoginPage(params(locale)));

      expect(text(elements.find((element) => element.type === 'h1'))).toBe(heading);
      expect(elements.some((element) => element.type === 'p' && text(element) === subtitle)).toBe(
        true,
      );
      expect(elements.some((element) => element.type === SignInForm)).toBe(true);
    },
  );

  it.each([
    ['en', 'Sign In · Archipelago'],
    ['uk', 'Вхід · Archipelago'],
  ])('sets the tab title in %s (AC-1)', async (locale, title) => {
    expect(await generateMetadata(params(locale))).toEqual({ title });
  });

  it('calls notFound() for an unknown locale (AC-1)', async () => {
    await expect(LoginPage(params('fr'))).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('renders SignInForm without a recovery prop and never reads searchParams (AC-3)', async () => {
    const props = { ...params('en') };
    Object.defineProperty(props, 'searchParams', {
      get() {
        throw new Error('searchParams read');
      },
    });

    const elements = collect(await LoginPage(props));

    const form = elements.find((element) => element.type === SignInForm);
    expect(form).toBeDefined();
    expect(form?.props).not.toHaveProperty('recovery');
  });
});
