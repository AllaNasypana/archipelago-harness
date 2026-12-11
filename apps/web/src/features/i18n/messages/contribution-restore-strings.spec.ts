import en from './en.json';
import uk from './uk.json';
import { messageKeys } from '../utils/messages';

const P = 'contributions.list.restriction';
const EXPECTED = {
  [`${P}.goalArchived`]: ['Goal archived', 'Ціль в архіві'],
  [`${P}.projectArchived`]: ['Project archived', 'Проєкт в архіві'],
  [`${P}.bothArchived`]: ['Goal and project archived', 'Ціль і проєкт в архіві'],
  [`${P}.restoreGoal`]: ['Restore Goal', 'Відновити ціль'],
  [`${P}.restoreProject`]: ['Restore Project', 'Відновити проєкт'],
  [`${P}.restoreGoalLabel`]: ['Restore Goal “{goal}”', 'Відновити ціль «{goal}»'],
  [`${P}.restoreProjectLabel`]: ['Restore Project “{project}”', 'Відновити проєкт «{project}»'],
  [`${P}.projectArchivedToast`]: [
    "This goal's project was archived, so the goal wasn't restored.",
    'Проєкт цієї цілі заархівували, тому ціль не відновлено.',
  ],
} as const;

function read(messages: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) =>
        typeof node === 'object' && node !== null
          ? (node as Record<string, unknown>)[key]
          : undefined,
      messages,
    );
}

describe('Restore from a Contribution row strings (US-04-14-web AC-1 to AC-4, NFR-005)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });

  it('keeps the same key set in en and uk', () => {
    const enKeys = messageKeys(en);

    expect(enKeys).toEqual(expect.arrayContaining(Object.keys(EXPECTED)));
    expect([...messageKeys(uk)].sort()).toEqual([...enKeys].sort());
  });
});
