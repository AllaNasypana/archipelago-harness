import { getMessages } from '@/features/i18n';
import { firstProjectTitle } from './first-project-title';

const TITLES = {
  en: {
    review: 'Review your first project · Archipelago',
    create: 'Create your first project · Archipelago',
  },
  uk: {
    review: 'Перегляньте свій перший проєкт · Archipelago',
    create: 'Створіть свій перший проєкт · Archipelago',
  },
} as const;

describe.each(['en', 'uk'] as const)('firstProjectTitle in %s (US-06-14-web AC-4)', (locale) => {
  const messages = getMessages(locale);

  it('is the review title for a project id (AC-4)', () => {
    expect(firstProjectTitle(messages, { project: 'p-1' })).toBe(TITLES[locale].review);
  });

  it.each([
    ['no project', {}],
    ['an empty project', { project: '' }],
    ['a repeated project', { project: ['a', 'b'] }],
  ])('is the create title for %s (AC-4)', (_name, query) => {
    expect(firstProjectTitle(messages, query)).toBe(TITLES[locale].create);
  });
});
