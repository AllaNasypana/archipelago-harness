import type { NextStep } from '../types';
import { nextStepView } from './next-step-view';

const WEEK = '2026-11-23';
const projects = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    id: `p-${index + 1}`,
    name: `Area ${index + 1}`,
  }));

type Texts = { title: string; text: string; label: string };
type Case = [string, NextStep, { href: string; isCreate: boolean }, Texts, Texts];
const cases: Case[] = [
  [
    'the plan',
    { kind: 'plan' },
    { href: `weekly-focus?week=${WEEK}`, isCreate: true },
    {
      title: 'Nothing is planned or recorded this week',
      text: 'Choose the goals to focus on this week, or record the time you have already spent.',
      label: 'Create Weekly Plan',
    },
    {
      title: 'Цього тижня нічого не заплановано й не записано',
      text: 'Оберіть цілі, на яких зосередитеся цього тижня, або запишіть час, який уже витратили.',
      label: 'Створити тижневий план',
    },
  ],
  [
    'the first Project',
    { kind: 'first_project' },
    { href: 'projects/create', isCreate: true },
    {
      title: 'Start with your first project',
      text: 'A project groups your goals. Create one, then add a goal and plan your week.',
      label: 'Create First Project',
    },
    {
      title: 'Почніть із першого проєкту',
      text: 'Проєкт об’єднує ваші цілі. Створіть його, потім додайте ціль і сплануйте тиждень.',
      label: 'Створити перший проєкт',
    },
  ],
  [
    'the first Goal of one Project',
    { kind: 'first_goal', projects: [{ id: 'p-1', name: 'Health' }] },
    { href: 'goals/create?projectId=p-1', isCreate: true },
    {
      title: '“Health” has no goals yet',
      text: 'Add a goal to this project to plan your week and record time.',
      label: 'Create First Goal',
    },
    {
      title: '«Health» ще не має цілей',
      text: 'Додайте ціль до цього проєкту, щоб спланувати тиждень і записувати час.',
      label: 'Створити першу ціль',
    },
  ],
  [
    'the first Goal of several Projects',
    { kind: 'first_goal', projects: projects(2) },
    { href: 'goals/create', isCreate: true },
    {
      title: 'Your 2 projects have no goals yet',
      text: 'Add a goal to one of them to plan your week and record time.',
      label: 'Create First Goal',
    },
    {
      title: '2 проєкти ще не мають цілей',
      text: 'Додайте ціль до одного з них, щоб спланувати тиждень і записувати час.',
      label: 'Створити першу ціль',
    },
  ],
  [
    'all Goals',
    { kind: 'goals' },
    { href: 'goals?view=all', isCreate: false },
    {
      title: 'No active goals',
      text: 'Every goal is completed or archived. Create a goal, or reopen or restore one, to plan your week.',
      label: 'Go to Goals',
    },
    {
      title: 'Немає активних цілей',
      text: 'Усі цілі виконано або заархівовано. Створіть нову ціль, відкрийте знову або відновіть наявну, щоб спланувати тиждень.',
      label: 'Перейти до цілей',
    },
  ],
  [
    'all Projects',
    { kind: 'projects' },
    { href: 'projects?status=all', isCreate: false },
    {
      title: 'No active projects',
      text: 'Every project is archived. Restore one or create a new one to plan your week.',
      label: 'Go to Projects',
    },
    {
      title: 'Немає активних проєктів',
      text: 'Усі проєкти заархівовано. Відновіть один із них або створіть новий, щоб спланувати тиждень.',
      label: 'Перейти до проєктів',
    },
  ],
];

describe('nextStepView (AC-1, AC-2, AC-3, AC-4, AC-5)', () => {
  it.each(cases)(
    'gives the texts and the link of %s in en and uk (AC-1..AC-5)',
    (_name, step, { href, isCreate }, en, uk) => {
      for (const [locale, { title, text, label }] of [
        ['en', en],
        ['uk', uk],
      ] as const) {
        const link = { href: `/${locale}/${href}`, label, isCreate };

        expect(nextStepView(locale, step, WEEK)).toMatchObject({ title, text, link });
      }
    },
  );

  it.each([
    [2, '2 проєкти ще не мають цілей'],
    [5, '5 проєктів ще не мають цілей'],
    [21, '21 проєкт ще не має цілей'],
  ])('counts %i Projects in uk (AC-4)', (count, title) => {
    const view = nextStepView('uk', { kind: 'first_goal', projects: projects(count) }, WEEK);

    expect(view.title).toBe(title);
  });

  it('shows a Project name that looks like a placeholder as written (AC-4)', () => {
    const step: NextStep = { kind: 'first_goal', projects: [{ id: 'p-1', name: '{count} $&' }] };

    expect(nextStepView('en', step, WEEK).title).toBe('“{count} $&” has no goals yet');
  });
});
