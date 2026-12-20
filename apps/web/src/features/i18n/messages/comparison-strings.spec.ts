import en from './en.json';
import uk from './uk.json';

const EXPECTED = {
  'focus.comparison.versionGroup': ['Plan version to compare', 'Версія плану для порівняння'],
  'focus.comparison.original': ['Original v{version}', 'Початковий v{version}'],
  'focus.comparison.description': [
    "Actual attention is each goal's share of all the time recorded this week in Contributions, compared with version {number} of the plan.",
    'Фактична увага — це частка кожної цілі в усьому часі, записаному цього тижня у Внесках, порівняно з версією {number} плану.',
  ],
  'focus.comparison.plannedColumn': ['Planned (v{number})', 'Заплановано (v{number})'],
  'focus.comparison.actualColumn': ['Actual', 'Фактична'],
  'focus.comparison.plannedLine': ['Planned: {percent}', 'Заплановано: {percent}'],
  'focus.comparison.unplanned': ['Unplanned Attention', 'Незапланована увага'],
  'focus.comparison.notPlanned': ['Not planned', 'Не заплановано'],
  'focus.comparison.allPlanned': [
    'All recorded time went to the goals of this plan.',
    'Увесь записаний час пішов на цілі цього плану.',
  ],
  'focus.comparison.noActual.title': ['No actual data', 'Немає фактичних даних'],
  'focus.comparison.noActual.text': [
    'No time is recorded for this week yet, so there is nothing to compare with the plan.',
    'За цей тиждень ще не записано часу, тож порівнювати з планом нічого.',
  ],
  'focus.comparison.goToContributions': ['Go to Contributions', 'Перейти до Внесків'],
  'focus.comparison.noPlanText': [
    'Confirm a weekly plan to compare it with the time you record.',
    'Підтвердіть тижневий план, щоб порівняти його із записаним часом.',
  ],
  'focus.comparison.aboutRounding': ['About rounding', 'Про округлення'],
  'focus.comparison.rounding': [
    'Percentages are rounded for display; totals are calculated from exact tracked minutes.',
    'Відсотки округлено для показу; підсумки обчислено з точних записаних хвилин.',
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

describe('Comparison strings (US-06-11-web AC-1 to AC-6)', () => {
  it.each(Object.entries(EXPECTED))('has %s in en and uk', (path, [english, ukrainian]) => {
    expect(read(en, path)).toBe(english);
    expect(read(uk, path)).toBe(ukrainian);
  });
});
