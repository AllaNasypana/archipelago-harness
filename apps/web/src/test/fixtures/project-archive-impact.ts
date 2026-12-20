import type { Locale } from '@/features/i18n';
import { impactList } from './goal-impact';

/** The Archive Project dialog's texts, as the spec states them (US-06-22-web Strings). */
const GOALS = {
  en: {
    one: 'Its {count} goal will be archived too. It keeps its status and is restored with the project.',
    other:
      'Its {count} goals will be archived too. They keep their statuses and are restored with the project.',
  },
  uk: {
    one: 'Його {count} ціль також буде архівовано. Вона збереже свій статус і відновиться разом із проєктом.',
    few: 'Його {count} цілі також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.',
    many: 'Його {count} цілей також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.',
  },
};

const WEEKS = {
  en: {
    one: 'Goals of this project are in your plan for {weeks}. They stay there, marked Archived, and this plan will need a review.',
    other:
      'Goals of this project are in your plans for {weeks}. They stay there, marked Archived, and these plans will need a review.',
  },
  uk: {
    one: 'Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою «Архівна», а цей план потребуватиме перегляду.',
    other:
      'Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою «Архівна», а ці плани потребуватимуть перегляду.',
  },
};

/** The two lines that are always in the list (kept keys `blocksWork`, `nothingDeleted`). */
export const PROJECT_STATIC_LINES: Record<Locale, { blocksWork: string; nothingDeleted: string }> =
  {
    en: {
      blocksWork:
        "You can't create goals, add contributions or update progress until you restore it.",
      nothingDeleted: 'Nothing is deleted. You can restore the project at any time.',
    },
    uk: {
      blocksWork:
        'Доки ви його не відновите, не можна створювати цілі, додавати внески чи оновлювати прогрес.',
      nothingDeleted: 'Нічого не видаляється. Проєкт можна відновити будь-коли.',
    },
  };

/** The Goals line for `count` Goals (the counts the tests use: 1, 2, 3, 5). */
export function projectGoalsLine(locale: Locale, count: number): string {
  const text =
    locale === 'en'
      ? GOALS.en[count === 1 ? 'one' : 'other']
      : GOALS.uk[count === 1 ? 'one' : count < 5 ? 'few' : 'many'];
  return text.replace('{count}', String(count));
}

/** The weeks line for the first `count` Weeks of IMPACT_WEEKS. */
export function projectWeeksLine(locale: Locale, count: number): string {
  return WEEKS[locale][count === 1 ? 'one' : 'other'].replace('{weeks}', impactList(locale, count));
}

/** The whole list in order, minus the absent lines (AC-1, AC-2). */
export function projectDialogItems(locale: Locale, goalCount: number, weekCount: number): string[] {
  const { blocksWork, nothingDeleted } = PROJECT_STATIC_LINES[locale];
  return [
    ...(goalCount > 0 ? [projectGoalsLine(locale, goalCount)] : []),
    blocksWork,
    ...(weekCount > 0 ? [projectWeeksLine(locale, weekCount)] : []),
    nothingDeleted,
  ];
}
