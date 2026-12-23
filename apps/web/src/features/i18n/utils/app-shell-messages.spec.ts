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
      pageTitle: 'Alignment Dashboard · Archipelago',
      heading: 'Alignment Dashboard',
      currentWeekBadge: 'Current week',
      period: { label: 'Period', current: 'Current Week', previous: 'Previous Week' },
      summary: {
        label: 'Summary',
        tracked: 'Tracked Time',
        trackedLine: {
          current: 'All time recorded this week, planned or not',
          previous: 'All time recorded that week, planned or not',
        },
        focus: 'Focus Attention',
        focusLine: '{duration} on the goals of the plan',
        unplanned: 'Unplanned Attention',
        unplannedLine: '{duration} outside the plan',
        noPlan: 'No confirmed plan',
        noActual: 'No actual data',
      },
      loadError: {
        title: 'The dashboard could not be loaded',
        text: 'Nothing is shown, so that no outdated value is taken for a current one.',
        retry: 'Try again',
      },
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
      pageTitle: 'Дашборд узгодженості · Archipelago',
      heading: 'Дашборд узгодженості',
      currentWeekBadge: 'Поточний тиждень',
      period: { label: 'Період', current: 'Поточний тиждень', previous: 'Попередній тиждень' },
      summary: {
        label: 'Підсумок',
        tracked: 'Записаний час',
        trackedLine: {
          current: 'Увесь час, записаний цього тижня, запланований чи ні',
          previous: 'Увесь час, записаний того тижня, запланований чи ні',
        },
        focus: 'Увага на фокусі',
        focusLine: '{duration} на цілі плану',
        unplanned: 'Незапланована увага',
        unplannedLine: '{duration} поза планом',
        noPlan: 'Немає підтвердженого плану',
        noActual: 'Немає фактичних даних',
      },
      loadError: {
        title: 'Не вдалося завантажити дашборд',
        text: 'Нічого не показано, щоб застаріле значення не було сприйняте як поточне.',
        retry: 'Спробувати ще раз',
      },
    },
  },
} as const;

describe('appShell and dashboard messages', () => {
  it.each(['en', 'uk'] as const)('has the spec texts in %s (AC-1..AC-6)', (locale) => {
    const messages = getMessages(locale) as unknown as Record<string, unknown>;

    expect(messages.appShell).toEqual(expected[locale].appShell);
    expect(messages.dashboard).toEqual(expected[locale].dashboard);
  });
});
