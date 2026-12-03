import en from '../messages/en.json';
import uk from '../messages/uk.json';
import type { DeepPartial, Messages } from '../types';
import { getMessages, messageKeys, resolveMessages } from './messages';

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
    'projects.list.goalsCount',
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
