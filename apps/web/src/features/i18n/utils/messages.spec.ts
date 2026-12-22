import en from '../messages/en.json';
import uk from '../messages/uk.json';
import type { DeepPartial, Messages } from '../types';
import { formatPlural } from './format-plural';
import { getMessages, isPluralMessage, messageKeys, resolveMessages } from './messages';

const base = {
  common: { appName: 'Archipelago', appDescription: 'Describe' },
  home: { tagline: 'Tagline', workspaceSetup: 'Workspace setup' },
};

function resolve(override: object) {
  return resolveMessages(base as unknown as Messages, override as DeepPartial<Messages>) as unknown;
}

function onlyIn(left: object, right: object): string[] {
  const rightKeys = new Set(messageKeys(right));
  return messageKeys(left).filter((key) => !rightKeys.has(key));
}

describe('resolveMessages', () => {
  it('uses the en text for a key missing in the override (AC-4)', () => {
    expect(resolve({ home: { tagline: 'Слоган' } })).toEqual({
      common: base.common,
      home: { tagline: 'Слоган', workspaceSetup: 'Workspace setup' },
    });
  });

  it('uses the en namespace when the override lacks it (AC-4)', () => {
    expect(resolve({ home: { tagline: 'Слоган', workspaceSetup: 'Простір' } })).toMatchObject({
      common: base.common,
    });
  });

  it('uses the en text for an empty-string override value (AC-4)', () => {
    expect(resolve({ common: { appName: '', appDescription: 'Опис' } })).toMatchObject({
      common: { appName: 'Archipelago', appDescription: 'Опис' },
    });
  });

  it('keeps every base key when the override is empty (AC-4)', () => {
    expect(messageKeys(resolve({}) as object)).toEqual(messageKeys(base));
  });
});

describe('getMessages', () => {
  it('returns uk text where present (AC-4)', () => {
    expect(getMessages('uk')).toMatchObject({
      home: { workspaceSetup: 'Налаштування робочого простору' },
    });
  });

  it('returns every en key for uk (AC-4)', () => {
    expect(messageKeys(getMessages('uk'))).toEqual(messageKeys(en));
  });
});

describe('message files', () => {
  it('flattens nested keys to dotted paths (AC-5)', () => {
    expect(messageKeys({ a: { b: 'x', c: { d: 'y' } }, e: 'z' }).sort()).toEqual([
      'a.b',
      'a.c.d',
      'e',
    ]);
  });

  it('detects a key present in only one object, in both directions (AC-5)', () => {
    const left = { a: { b: 'x', onlyLeft: 'y' } };
    const right = { a: { b: 'x' }, onlyRight: 'z' };
    expect(onlyIn(left, right)).toEqual(['a.onlyLeft']);
    expect(onlyIn(right, left)).toEqual(['onlyRight']);
  });

  it('en and uk have the same keys (AC-5)', () => {
    expect(messageKeys(en)).not.toHaveLength(0);
    expect({ onlyInEn: onlyIn(en, uk), onlyInUk: onlyIn(uk, en) }).toEqual({
      onlyInEn: [],
      onlyInUk: [],
    });
  });

  it.each([['common.loading'], ['fields.showPassword'], ['fields.hidePassword']])(
    '%s is real, non-empty text that differs between en and uk (AC-7)',
    (key) => {
      const read = (messages: object) =>
        key
          .split('.')
          .reduce<unknown>(
            (node, part) => (node as Record<string, unknown> | undefined)?.[part],
            messages,
          );

      expect(read(en)).toEqual(expect.any(String));
      expect(read(en)).not.toBe('');
      expect(read(uk)).toEqual(expect.any(String));
      expect(read(uk)).not.toBe('');
      expect(read(uk)).not.toBe(read(en));
    },
  );

  it.each([
    'projects.list.pageTitle',
    'projects.list.heading',
    'projects.list.subtitle',
    'projects.list.create',
    'projects.list.filterLabel',
    'projects.list.filters.active',
    'projects.list.filters.archived',
    'projects.list.filters.all',
    'projects.list.columns.name',
    'projects.list.columns.priority',
    'projects.list.columns.goals',
    'projects.list.columns.actions',
    'projects.list.view',
    'projects.list.empty.title',
    'projects.list.empty.text',
    'projects.list.emptyArchived.title',
    'projects.list.emptyArchived.text',
    'projects.list.loadError.title',
    'projects.list.loadError.text',
  ])('%s is real, non-empty text in en and in uk (AC-7)', (key) => {
    const read = (messages: object) =>
      key
        .split('.')
        .reduce<unknown>(
          (node, part) => (node as Record<string, unknown> | undefined)?.[part],
          messages,
        );

    expect(read(en)).toEqual(expect.any(String));
    expect(read(en)).not.toBe('');
    expect(read(uk)).toEqual(expect.any(String));
    expect(read(uk)).not.toBe('');
  });

  const GOAL_DETAILS_KEYS = [
    'pageTitle',
    'heading',
    'detailsTitle',
    'project',
    'description',
    'noDescription',
    'priority',
    'status',
    'deadline',
    'noDeadline',
    'statusActive',
    'statusCompleted',
    'overdue',
    'archived',
    'projectArchived',
    'progressTitle',
    'progressLocked',
    'progressAtMax',
    'contributionsTitle',
    'contributionsEmptyTitle',
    'contributionsEmptyText',
    'archivedTitle',
    'archivedText',
    'projectArchivedTitle',
    'projectArchivedText',
    'bothArchivedTitle',
    'bothArchivedText',
    'goToProject',
    'loadError.title',
    'loadError.text',
    'loadError.retry',
    'notFound.title',
    'notFound.text',
  ].map((key) => `goals.details.${key}`);

  it.each([
    ...GOAL_DETAILS_KEYS,
    'priorityOptions.P1.label',
    'priorityOptions.P1.hint',
    'priorityOptions.P2.hint',
    'priorityOptions.P3.hint',
  ])('%s is real, non-empty text in en and in uk (AC-5, AC-7)', (key) => {
    const read = (messages: object) =>
      key
        .split('.')
        .reduce<unknown>(
          (node, part) => (node as Record<string, unknown> | undefined)?.[part],
          messages,
        );

    expect(read(en)).toEqual(expect.any(String));
    expect(read(en)).not.toBe('');
    expect(read(uk)).toEqual(expect.any(String));
    expect(read(uk)).not.toBe('');
  });

  it('moves the priority labels from projects.form to the top level (AC-7)', () => {
    expect(en).not.toHaveProperty('projects.form.priorityOptions');
    expect(uk).not.toHaveProperty('projects.form.priorityOptions');
    expect(en).toHaveProperty('priorityOptions.P1.hint', 'High focus');
    expect(uk).toHaveProperty('priorityOptions.P1.hint', 'Високий фокус');
  });

  it('keeps the placeholders of the goal strings in both locales (AC-5)', () => {
    const goals = (messages: unknown) =>
      (messages as { goals: { details: Record<string, string> } }).goals.details;
    expect(goals(en).progressAtMax).toContain('{percent}');
    expect(goals(uk).progressAtMax).toContain('{percent}');
    for (const key of ['projectArchivedTitle', 'bothArchivedText'] as const) {
      expect(goals(en)[key]).toContain('{project}');
      expect(goals(uk)[key]).toContain('{project}');
    }
  });
});

describe('Version History strings (US-06-10-web AC-1, AC-4)', () => {
  const read = (messages: object, key: string) =>
    ('focus.history.' + key)
      .split('.')
      .reduce<unknown>(
        (node, part) => (node as Record<string, unknown> | undefined)?.[part],
        messages,
      );
  const TEXT_KEYS = [
    'columns.version',
    'columns.goals',
    'version',
    'original',
    'current',
    'view',
    'hide',
    'versionName',
    'snapshotTitle',
    'noPlan.text',
    'noPlan.pastText',
    'noPlan.goToPlan',
  ];

  it.each(TEXT_KEYS)('focus.history.%s is real, non-empty text in en and in uk (AC-1)', (key) => {
    for (const messages of [en, uk]) {
      expect(read(messages, key)).toEqual(expect.any(String));
      expect(read(messages, key)).not.toBe('');
    }
    expect(read(uk, key)).not.toBe(read(en, key));
  });

  it('keeps the {number} placeholder of the version strings in both locales (AC-1)', () => {
    for (const key of ['version', 'versionName', 'snapshotTitle']) {
      expect(read(en, key)).toContain('{number}');
      expect(read(uk, key)).toContain('{number}');
    }
  });

  it.each([
    ['count', 'en', 1, '1 version'],
    ['count', 'en', 2, '2 versions'],
    ['count', 'uk', 1, '1 версія'],
    ['count', 'uk', 2, '2 версії'],
    ['count', 'uk', 5, '5 версій'],
    ['goals', 'en', 1, '1 goal'],
    ['goals', 'en', 3, '3 goals'],
    ['goals', 'uk', 1, '1 ціль'],
    ['goals', 'uk', 3, '3 цілі'],
    ['goals', 'uk', 5, '5 цілей'],
  ] as const)('focus.history.%s in %s for %i reads "%s" (AC-1)', (key, locale, count, text) => {
    const message = read(getMessages(locale), key);

    expect(isPluralMessage(message)).toBe(true);
    expect(formatPlural(locale, message as never, count)).toBe(text);
  });
});

describe('plural messages', () => {
  const pluralBase = {
    list: { goalsCount: { one: '{count} goal', other: '{count} goals' }, title: 'Goals' },
  };
  const resolvePlural = (override: object) =>
    resolveMessages(
      pluralBase as unknown as Messages,
      override as DeepPartial<Messages>,
    ) as unknown;

  it.each([
    [{ other: 'x' }, true],
    [{ one: 'a', other: 'b' }, true],
    [{ one: 'a', few: 'b', many: 'c', other: 'd' }, true],
    ['text', false],
    [null, false],
    [{ one: 'a' }, false],
    [{ other: 1 }, false],
    [{ other: 'x', title: 'y' }, false],
    [{ list: { other: 'x' } }, false],
  ])('isPluralMessage(%j) is %s (AC-2)', (value, expected) => {
    expect(isPluralMessage(value)).toBe(expected);
  });

  it('keeps the non-empty override categories, including few and many (AC-2)', () => {
    expect(
      resolvePlural({
        list: {
          goalsCount: {
            one: '{count} ціль',
            few: '{count} цілі',
            many: '{count} цілей',
            other: '{count} цілі',
          },
        },
      }),
    ).toEqual({
      list: {
        goalsCount: {
          one: '{count} ціль',
          few: '{count} цілі',
          many: '{count} цілей',
          other: '{count} цілі',
        },
        title: 'Goals',
      },
    });
  });

  it.each([
    ['an empty other', { one: 'a', other: '' }],
    ['a missing other', { one: 'a' }],
    ['a string instead of an object', 'text'],
  ])('keeps the en object for %s (AC-2)', (_name, goalsCount) => {
    expect(resolvePlural({ list: { goalsCount } })).toEqual(pluralBase);
  });

  it('keeps the en text for an empty category of the override (AC-2)', () => {
    expect(resolvePlural({ list: { goalsCount: { one: '', other: 'b' } } })).toEqual({
      list: { goalsCount: { one: '{count} goal', other: 'b' }, title: 'Goals' },
    });
  });

  it('still merges plain strings and trees as before (AC-2)', () => {
    expect(resolvePlural({ list: { title: 'Цілі' } })).toEqual({
      list: { goalsCount: pluralBase.list.goalsCount, title: 'Цілі' },
    });
  });

  it('counts a plural object as one leaf key (AC-2)', () => {
    expect(messageKeys(pluralBase).sort()).toEqual(['list.goalsCount', 'list.title']);
  });

  it('renders the uk Goals count through formatPlural (AC-2)', () => {
    const { goalsCount } = getMessages('uk').projects.list;

    expect(formatPlural('uk', goalsCount, 5)).toBe('5 цілей');
    expect(formatPlural('uk', goalsCount, 3)).toBe('3 цілі');
    expect(formatPlural('uk', goalsCount, 21)).toBe('21 ціль');
    expect(formatPlural('en', getMessages('en').projects.list.goalsCount, 1)).toBe('1 goal');
  });

  const pluralObjects = (node: unknown, path = ''): [string, Record<string, unknown>][] => {
    if (typeof node !== 'object' || node === null) return [];
    if (isPluralMessage(node)) return [[path, node as Record<string, unknown>]];
    return Object.entries(node).flatMap(([key, value]) =>
      pluralObjects(value, path === '' ? key : `${path}.${key}`),
    );
  };
  const CATEGORIES = { en: ['one', 'other'], uk: ['few', 'many', 'one', 'other'] } as const;

  /** A plural object either counts in every text or in none (US-06-21-web: weeks lines). */
  const countsAgree = (message: Record<string, unknown>) => {
    const holds = Object.values(message).map((text) => String(text).includes('{count}'));
    return holds.every(Boolean) || !holds.some(Boolean);
  };

  it.each(['en', 'uk'] as const)(
    'every %s plural object has exactly its locale categories, each non-empty, all with {count} or none (AC-2, US-06-21-web)',
    (locale) => {
      const found = pluralObjects(locale === 'en' ? en : uk);

      expect(found.map(([path]) => path)).toContain('projects.list.goalsCount');
      for (const [, message] of found) {
        expect(Object.keys(message).sort()).toEqual([...CATEGORIES[locale]]);
        for (const text of Object.values(message)) {
          expect(text).toEqual(expect.any(String));
          expect(text).not.toBe('');
        }
        expect(countsAgree(message)).toBe(true);
      }
    },
  );

  it('fails a plural object that mixes texts with and without {count} (US-06-21-web)', () => {
    expect(countsAgree({ one: '{count} goal', other: 'goals' })).toBe(false);
    expect(countsAgree({ one: 'a goal', other: '{count} goals' })).toBe(false);
    expect(countsAgree({ one: 'a goal', other: 'goals' })).toBe(true);
    expect(countsAgree({ one: '{count} goal', other: '{count} goals' })).toBe(true);
  });

  it('has the same plural keys in en and uk (AC-2)', () => {
    expect(pluralObjects(uk).map(([path]) => path)).toEqual(
      pluralObjects(en).map(([path]) => path),
    );
  });
});

describe('goal impact messages (US-06-21-web AC-1, AC-2, AC-3, AC-4)', () => {
  const at = (tree: unknown, path: string): unknown =>
    path
      .split('.')
      .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], tree);
  const WEEKS = 'goals.details';

  it.each([
    [
      'en',
      'archiveDialog.weeks',
      {
        one: 'It is in your plan for {weeks}. It stays there, marked Archived, and this plan will need a review.',
        other:
          'It is in your plans for {weeks}. It stays there, marked Archived, and these plans will need a review.',
      },
    ],
    [
      'en',
      'completeDialog.weeks',
      {
        one: 'It is in your plan for {weeks}, which will need a review.',
        other: 'It is in your plans for {weeks}, which will need a review.',
      },
    ],
  ] as const)(
    'has the %s plural %s with {weeks} and no {count} (AC-1, AC-2)',
    (locale, key, expected) => {
      expect(at(locale === 'en' ? en : uk, `${WEEKS}.${key}`)).toEqual(expected);
    },
  );

  const UK_ARCHIVE_ONE =
    'Вона є у вашому плані на {weeks}; вона залишиться там із позначкою «Архівна», а цей план потребуватиме перегляду.';
  const UK_ARCHIVE_MANY =
    'Вона є у ваших планах на {weeks}; вона залишиться там із позначкою «Архівна», а ці плани потребуватимуть перегляду.';
  const UK_COMPLETE_ONE = 'Вона є у вашому плані на {weeks}, який потребуватиме перегляду.';
  const UK_COMPLETE_MANY = 'Вона є у ваших планах на {weeks}, які потребуватимуть перегляду.';

  it('has the uk plurals of the weeks lines in four categories (AC-1, AC-2)', () => {
    expect(at(uk, `${WEEKS}.archiveDialog.weeks`)).toEqual({
      one: UK_ARCHIVE_ONE,
      few: UK_ARCHIVE_MANY,
      many: UK_ARCHIVE_MANY,
      other: UK_ARCHIVE_MANY,
    });
    expect(at(uk, `${WEEKS}.completeDialog.weeks`)).toEqual({
      one: UK_COMPLETE_ONE,
      few: UK_COMPLETE_MANY,
      many: UK_COMPLETE_MANY,
      other: UK_COMPLETE_MANY,
    });
  });

  it.each([
    ['en', 'completeDialog.staysInCurrentWeek', 'It stays in the plan of this week as completed.'],
    ['uk', 'completeDialog.staysInCurrentWeek', 'Вона залишиться в плані цього тижня як виконана.'],
  ] as const)('has the %s text of %s (AC-2, AC-3, AC-4)', (locale, key, text) => {
    expect(at(locale === 'en' ? en : uk, `${WEEKS}.${key}`)).toBe(text);
  });

  it.each([
    ['en', 'impact.loading', 'Checking your weekly plans…'],
    ['uk', 'impact.loading', 'Перевіряємо ваші тижневі плани…'],
    ['en', 'impact.error', "Couldn't check your weekly plans."],
    ['uk', 'impact.error', 'Не вдалося перевірити ваші тижневі плани.'],
  ] as const)(
    'has the %s text of common.%s, moved from the Goal details (US-06-22-web AC-3, AC-4)',
    (locale, key, text) => {
      const messages = locale === 'en' ? en : uk;

      expect(at(messages, `common.${key}`)).toBe(text);
      expect(at(messages, `${WEEKS}.impact`)).toBeUndefined();
    },
  );

  it.each(['en', 'uk'] as const)(
    'drops the Weekly Focus and keeps-statuses bullets of the Goal and Project dialogs in %s (AC-1, AC-2)',
    (locale) => {
      const messages = locale === 'en' ? en : uk;

      expect(at(messages, `${WEEKS}.archiveDialog.weeklyFocus`)).toBeUndefined();
      expect(at(messages, `${WEEKS}.completeDialog.weeklyFocus`)).toBeUndefined();
      expect(at(messages, 'projects.details.archiveDialog.weeklyFocus')).toBeUndefined();
      expect(at(messages, 'projects.details.archiveDialog.keepsStatuses')).toBeUndefined();
    },
  );
});

describe('Archive Project dialog messages (US-06-22-web AC-1, AC-2)', () => {
  const dialog = (messages: typeof en) =>
    messages.projects.details.archiveDialog as Record<string, unknown>;

  it('has the en plural of the Goals line, a {count} in each form (AC-1)', () => {
    expect(dialog(en).goals).toEqual({
      one: 'Its {count} goal will be archived too. It keeps its status and is restored with the project.',
      other:
        'Its {count} goals will be archived too. They keep their statuses and are restored with the project.',
    });
  });

  it('has the uk plural of the Goals line in four categories, a {count} in each (AC-1)', () => {
    const few =
      'Його {count} цілі також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.';
    const many =
      'Його {count} цілей також буде архівовано. Вони збережуть свої статуси та відновляться разом із проєктом.';
    expect(dialog(uk).goals).toEqual({
      one: 'Його {count} ціль також буде архівовано. Вона збереже свій статус і відновиться разом із проєктом.',
      few,
      many,
      other: many,
    });
  });

  it('has the en plural of the weeks line with {weeks} and no {count} (AC-1)', () => {
    expect(dialog(en).weeks).toEqual({
      one: 'Goals of this project are in your plan for {weeks}. They stay there, marked Archived, and this plan will need a review.',
      other:
        'Goals of this project are in your plans for {weeks}. They stay there, marked Archived, and these plans will need a review.',
    });
  });

  it('has the uk plural of the weeks line in four categories, with {weeks} and no {count} (AC-1)', () => {
    const other =
      'Цілі цього проєкту є у ваших планах на {weeks}. Вони залишаться там із позначкою «Архівна», а ці плани потребуватимуть перегляду.';
    expect(dialog(uk).weeks).toEqual({
      one: 'Цілі цього проєкту є у вашому плані на {weeks}. Вони залишаться там із позначкою «Архівна», а цей план потребуватиме перегляду.',
      few: other,
      many: other,
      other,
    });
  });

  it('keeps the other Archive Project texts (AC-1)', () => {
    for (const messages of [en, uk]) {
      for (const key of [
        'title',
        'intro',
        'blocksWork',
        'nothingDeleted',
        'cancel',
        'confirm',
        'error',
      ]) {
        expect(dialog(messages)[key]).toEqual(expect.any(String));
      }
    }
  });
});
