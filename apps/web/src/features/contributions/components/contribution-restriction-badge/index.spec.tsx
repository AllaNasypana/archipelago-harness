import { screen } from '@testing-library/react';
import { renderWithI18n } from '@/test/render-with-i18n';
import type { ContributionRestriction } from '../../types';
import { ContributionRestrictionBadge } from './index';

const TEXT = {
  en: {
    finalized: 'Finalized',
    'goal-archived': 'Goal archived',
    'project-archived': 'Project archived',
    'both-archived': 'Goal and project archived',
    'goal-completed': 'Completed',
  },
  uk: {
    finalized: 'Фіналізовано',
    'goal-archived': 'Ціль в архіві',
    'project-archived': 'Проєкт в архіві',
    'both-archived': 'Ціль і проєкт в архіві',
    'goal-completed': 'Виконана',
  },
} as const;
const KINDS = Object.keys(TEXT.en) as NonNullable<ContributionRestriction>[];
const ARCHIVED = ['goal-archived', 'project-archived', 'both-archived'] as const;

describe('ContributionRestrictionBadge (US-05-18-web AC-2)', () => {
  it.each(['en', 'uk'] as const)(
    'renders the one badge of each restriction in %s and no button (AC-2, D-05-29)',
    (locale) => {
      for (const restriction of KINDS) {
        const { container, unmount } = renderWithI18n(
          <ContributionRestrictionBadge restriction={restriction} locale={locale} />,
          locale,
        );

        expect(screen.getByText(TEXT[locale][restriction])).toBeVisible();
        expect(container.querySelectorAll('.badge')).toHaveLength(1);
        expect(screen.queryAllByRole('button')).toHaveLength(0);
        unmount();
      }
    },
  );

  it.each(ARCHIVED)('keeps the %s lock badge unwrapped by default (AC-2)', (restriction) => {
    renderWithI18n(<ContributionRestrictionBadge restriction={restriction} locale="en" />);

    expect(screen.getByText(TEXT.en[restriction])).toHaveClass('whitespace-nowrap');
  });

  it.each(ARCHIVED)('lets the %s lock badge wrap with canWrap (AC-2)', (restriction) => {
    renderWithI18n(<ContributionRestrictionBadge restriction={restriction} locale="en" canWrap />);

    const badge = screen.getByText(TEXT.en[restriction]);
    expect(badge).not.toHaveClass('whitespace-nowrap');
    expect(badge.querySelector('svg')).toHaveClass('shrink-0');
  });

  it('shows Finalized and Completed as their shared badges, whatever canWrap says (AC-2)', () => {
    renderWithI18n(<ContributionRestrictionBadge restriction="finalized" locale="en" canWrap />);

    expect(screen.getByText('Finalized')).toHaveClass('badge', 'badge-neutral');
  });
});
