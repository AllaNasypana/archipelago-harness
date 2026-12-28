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
      viewPlan: 'View Plan',
      reviewWeek: 'Review Week',
      updated: { title: 'Updated.', text: 'The values include your latest changes.' },
      comparison: {
        title: 'Attention Comparison',
        currentPlan: 'Current Plan',
        currentVersion: 'Current Plan v{version}',
        originalPlan: 'Original Plan',
        originalVersion: 'Original Plan v{version}',
        description: {
          current:
            "Actual is each goal's share of all the time recorded this week; Δ is Actual minus Planned, in percentage points.",
          previous:
            "Actual is each goal's share of all the time recorded that week; Δ is Actual minus Planned, in percentage points.",
        },
        noTime: {
          current: 'No time is recorded for this week yet, so only the plan is shown.',
          previous: 'No time is recorded for that week, so only the plan is shown.',
        },
        deviation: 'Deviation: Actual minus Planned',
        notCompared: 'Not compared',
        noPlan: {
          title: 'No weekly plan',
          withTime:
            'Time is recorded this week, but there is no confirmed plan to compare it with.',
          previous: 'That week ended without a confirmed plan. A plan cannot be added afterwards.',
          viewContributions: 'View the contributions of this week',
          viewPreviousContributions: 'View the contributions of that week',
        },
      },
      pastWeek: {
        badge: 'Past week',
        notFinalized: {
          title: 'That week is not finalized',
          description:
            'The plan is read-only. Contributions of that week can still change, and the values here change with them.',
        },
        finalized: {
          title: 'That week is finalized',
          description: 'Its plan and recorded time are locked.',
        },
        beforeFirstWeek: 'That week is before your first week in Archipelago, so it has no review.',
      },
      empty: {
        ready: {
          title: 'Nothing is planned or recorded this week',
          text: 'Choose the goals to focus on this week, or record the time you have already spent.',
        },
        noProject: {
          title: 'Start with your first project',
          text: 'A project groups your goals. Create one, then add a goal and plan your week.',
        },
        oneProject: {
          title: '“{project}” has no goals yet',
          text: 'Add a goal to this project to plan your week and record time.',
        },
        severalProjects: {
          title: {
            one: 'Your {count} project has no goals yet',
            other: 'Your {count} projects have no goals yet',
          },
          text: 'Add a goal to one of them to plan your week and record time.',
        },
        noActiveGoals: {
          title: 'No active goals',
          text: 'Every goal is completed or archived. Create a goal, or reopen or restore one, to plan your week.',
        },
        noActiveProjects: {
          title: 'No active projects',
          text: 'Every project is archived. Restore one or create a new one to plan your week.',
        },
        createFirstGoal: 'Create First Goal',
        goToProjects: 'Go to Projects',
      },
      insights: {
        title: 'Insights',
        none: {
          current: 'Nothing stands out this week: the recorded time follows the plan.',
          previous: 'Nothing stands out that week: the recorded time follows the plan.',
        },
        missingActivity: {
          title: 'Missing activity',
          text: {
            current: 'The week has a confirmed plan, but no time is recorded yet.',
            previous: 'That week has a confirmed plan, but no time is recorded.',
          },
        },
        underallocatedPlan: {
          title: 'Underallocated plan',
          text: '{percent} of Planned Attention is not allocated to any goal.',
        },
        unplannedAttention: {
          title: 'Unplanned attention',
          text: '{share} of the tracked time ({duration}) went to goals outside the plan.',
        },
        deviation: {
          above: 'Above the plan: {goal}',
          below: 'Below the plan: {goal}',
          text: 'Actual {actual}, Planned {planned} ({deviation}).',
        },
      },
      focusGoals: {
        title: 'Focus Goals',
        version: '(v{version})',
        description: {
          current:
            'The goals of the compared plan version, with the time recorded on each in this week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention.',
          previous:
            'The goals of the compared plan version, with the time recorded on each in that week and in all weeks. Progress is set by hand on each goal and is not part of Actual attention.',
        },
        weekTime: { current: 'This week', previous: 'That week' },
        allTime: 'All time',
        timeLine: '{label}: {duration}',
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
      viewPlan: 'Переглянути план',
      reviewWeek: 'Рефлексія тижня',
      updated: { title: 'Оновлено.', text: 'Значення враховують ваші останні зміни.' },
      comparison: {
        title: 'Порівняння уваги',
        currentPlan: 'Поточний план',
        currentVersion: 'Поточний план v{version}',
        originalPlan: 'Початковий план',
        originalVersion: 'Початковий план v{version}',
        description: {
          current:
            'Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня; Δ — це фактична мінус запланована, у відсоткових пунктах.',
          previous:
            'Фактична увага — це частка кожної цілі в усьому часі, записаному того тижня; Δ — це фактична мінус запланована, у відсоткових пунктах.',
        },
        noTime: {
          current: 'За цей тиждень ще не записано часу, тож показано лише план.',
          previous: 'За той тиждень не записано часу, тож показано лише план.',
        },
        deviation: 'Відхилення: фактична мінус запланована',
        notCompared: 'Не порівнюється',
        noPlan: {
          title: 'Немає тижневого плану',
          withTime:
            'Цього тижня записано час, але немає підтвердженого плану, з яким його порівняти.',
          previous:
            'Той тиждень завершився без підтвердженого плану. Додати план пізніше не можна.',
          viewContributions: 'Переглянути внески цього тижня',
          viewPreviousContributions: 'Переглянути внески того тижня',
        },
      },
      pastWeek: {
        badge: 'Минулий тиждень',
        notFinalized: {
          title: 'Той тиждень не фіналізовано',
          description:
            'План доступний лише для перегляду. Внески того тижня ще можна змінювати, і значення тут зміняться разом із ними.',
        },
        finalized: {
          title: 'Той тиждень фіналізовано',
          description: 'Його план і записаний час заблоковано.',
        },
        beforeFirstWeek:
          'Той тиждень передує вашому першому тижню в Archipelago, тож рефлексії для нього немає.',
      },
      empty: {
        ready: {
          title: 'Цього тижня нічого не заплановано й не записано',
          text: 'Оберіть цілі, на яких зосередитеся цього тижня, або запишіть час, який уже витратили.',
        },
        noProject: {
          title: 'Почніть із першого проєкту',
          text: 'Проєкт об’єднує ваші цілі. Створіть його, потім додайте ціль і сплануйте тиждень.',
        },
        oneProject: {
          title: '«{project}» ще не має цілей',
          text: 'Додайте ціль до цього проєкту, щоб спланувати тиждень і записувати час.',
        },
        severalProjects: {
          title: {
            one: '{count} проєкт ще не має цілей',
            few: '{count} проєкти ще не мають цілей',
            many: '{count} проєктів ще не мають цілей',
            other: '{count} проєкту ще не мають цілей',
          },
          text: 'Додайте ціль до одного з них, щоб спланувати тиждень і записувати час.',
        },
        noActiveGoals: {
          title: 'Немає активних цілей',
          text: 'Усі цілі виконано або заархівовано. Створіть нову ціль, відкрийте знову або відновіть наявну, щоб спланувати тиждень.',
        },
        noActiveProjects: {
          title: 'Немає активних проєктів',
          text: 'Усі проєкти заархівовано. Відновіть один із них або створіть новий, щоб спланувати тиждень.',
        },
        createFirstGoal: 'Створити першу ціль',
        goToProjects: 'Перейти до проєктів',
      },
      insights: {
        title: 'Спостереження',
        none: {
          current: 'Цього тижня нічого не вирізняється: записаний час відповідає плану.',
          previous: 'Того тижня нічого не вирізнялося: записаний час відповідає плану.',
        },
        missingActivity: {
          title: 'Немає активності',
          text: {
            current: 'Тиждень має підтверджений план, але часу ще не записано.',
            previous: 'Той тиждень має підтверджений план, але часу не записано.',
          },
        },
        underallocatedPlan: {
          title: 'План розподілено не повністю',
          text: '{percent} запланованої уваги не розподілено на жодну ціль.',
        },
        unplannedAttention: {
          title: 'Незапланована увага',
          text: '{share} записаного часу ({duration}) пішло на цілі поза планом.',
        },
        deviation: {
          above: 'Більше, ніж у плані: {goal}',
          below: 'Менше, ніж у плані: {goal}',
          text: 'Фактична {actual}, запланована {planned} ({deviation}).',
        },
      },
      focusGoals: {
        title: 'Фокусні цілі',
        version: '(v{version})',
        description: {
          current:
            'Цілі порівнюваної версії плану з часом, записаним на кожну за цей тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги.',
          previous:
            'Цілі порівнюваної версії плану з часом, записаним на кожну за той тиждень і за всі тижні. Прогрес задається вручну для кожної цілі й не входить до фактичної уваги.',
        },
        weekTime: { current: 'Цього тижня', previous: 'Того тижня' },
        allTime: 'За весь час',
        timeLine: '{label}: {duration}',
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
