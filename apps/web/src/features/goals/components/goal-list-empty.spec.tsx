import { render, screen } from '@testing-library/react';
import { PAGE_TITLE_ID } from '@/components/ui/page-header';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';
import { GoalListEmpty } from './goal-list-empty';

const TEXTS = {
  en: {
    title: 'No goals yet',
    text: 'Goals are concrete outcomes within your projects. Create the first one to start working toward it.',
    create: 'Create Goal',
  },
  uk: {
    title: 'Цілей ще немає',
    text: 'Цілі — це конкретні результати у ваших проєктах. Створіть першу, щоб почати працювати над нею.',
    create: 'Створити ціль',
  },
} as const;

beforeEach(() => {
  takeGoalFilterFocus('/en/goals');
  takeGoalFilterFocus('/uk/goals');
});

describe('GoalListEmpty', () => {
  it.each(['en', 'uk'] as const)(
    'shows the %s empty block with a Create Goal link (AC-4)',
    (locale) => {
      render(<GoalListEmpty locale={locale} />);

      expect(screen.getByRole('heading', { level: 2, name: TEXTS[locale].title })).toBeVisible();
      expect(screen.getByText(TEXTS[locale].text)).toBeVisible();
      expect(screen.getByRole('link', { name: TEXTS[locale].create })).toHaveAttribute(
        'href',
        `/${locale}/goals/create`,
      );
    },
  );

  it('renders no table (AC-4)', () => {
    render(<GoalListEmpty locale="en" />);

    expect(screen.queryByRole('table')).toBeNull();
  });

  it.each(['en', 'uk'] as const)(
    'renders the focus part for the %s bare list: a mark for it moves focus to the title (AC-4)',
    (locale) => {
      const title = document.createElement('h1');
      title.id = PAGE_TITLE_ID;
      title.tabIndex = -1;
      document.body.append(title);
      markGoalFilterFocus({ control: 'status', href: `/${locale}/goals` });

      render(<GoalListEmpty locale={locale} />);

      expect(title).toHaveFocus();
      title.remove();
    },
  );

  it('moves no focus without a mark (AC-4)', () => {
    render(<GoalListEmpty locale="en" />);

    expect(document.body).toHaveFocus();
  });
});
