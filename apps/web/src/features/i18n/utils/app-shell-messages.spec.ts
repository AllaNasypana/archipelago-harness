import { getMessages } from './messages';

const expected = {
  en: {
    appShell: {
      nav: {
        dashboard: 'Dashboard',
        projects: 'Projects',
        goals: 'Goals',
        contributions: 'Contributions',
        weeklyFocus: 'Weekly Focus',
        reflection: 'Reflection',
        workspace: 'Workspace',
        settings: 'Settings',
        account: 'Account',
        label: 'Main navigation',
      },
      collapse: 'Collapse',
      expand: 'Expand',
      menu: 'Menu',
      closeMenu: 'Close menu',
      profile: 'Profile',
      personalWorkspace: 'Personal Workspace',
      logOut: 'Log out',
    },
    dashboard: {
      pageTitle: 'Dashboard · Archipelago',
      heading: 'Dashboard',
      placeholder: 'Your alignment overview will appear here.',
    },
  },
  uk: {
    appShell: {
      nav: {
        dashboard: 'Дашборд',
        projects: 'Проєкти',
        goals: 'Цілі',
        contributions: 'Внески',
        weeklyFocus: 'Тижневий фокус',
        reflection: 'Рефлексія',
        workspace: 'Робочий простір',
        settings: 'Налаштування',
        account: 'Акаунт',
        label: 'Основна навігація',
      },
      collapse: 'Згорнути',
      expand: 'Розгорнути',
      menu: 'Меню',
      closeMenu: 'Закрити меню',
      profile: 'Профіль',
      personalWorkspace: 'Особистий робочий простір',
      logOut: 'Вийти',
    },
    dashboard: {
      pageTitle: 'Дашборд · Archipelago',
      heading: 'Дашборд',
      placeholder: "Тут з'явиться огляд вашої відповідності.",
    },
  },
} as const;

describe('appShell and dashboard messages', () => {
  it.each(['en', 'uk'] as const)('has the spec texts in %s (AC-1..AC-5)', (locale) => {
    const messages = getMessages(locale) as unknown as Record<string, unknown>;

    expect(messages.appShell).toEqual(expected[locale].appShell);
    expect(messages.dashboard).toEqual(expected[locale].dashboard);
  });
});
