import { getMessages } from '@/features/i18n';
import { firstGoalTitle } from './first-goal-title';

const TITLES = {
  en: {
    review: 'Review your first goal · Archipelago',
    create: 'Set your first goal · Archipelago',
  },
  uk: {
    review: 'Перегляньте свою першу ціль · Archipelago',
    create: 'Поставте свою першу ціль · Archipelago',
  },
} as const;

describe.each(['en', 'uk'] as const)('firstGoalTitle in %s (US-06-15-web AC-5)', (locale) => {
  const messages = getMessages(locale);

  it('is the review title for a goal id (AC-5)', () => {
    expect(firstGoalTitle(messages, { project: 'p-1', goal: 'g-1' })).toBe(TITLES[locale].review);
  });

  it.each([
    ['no goal', { project: 'p-1' }],
    ['an empty goal', { project: 'p-1', goal: '' }],
    ['a repeated goal', { project: 'p-1', goal: ['a', 'b'] }],
  ])('is the create title for %s (AC-5)', (_name, query) => {
    expect(firstGoalTitle(messages, query)).toBe(TITLES[locale].create);
  });
});
