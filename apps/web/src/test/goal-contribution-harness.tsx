import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddContributionTrigger } from '@/features/contributions/components/add-contribution-trigger';
import { GoalAddContribution } from '@/features/contributions/components/goal-contributions/goal-add-contribution';
import { GoalContributionDialog } from '@/features/contributions/components/goal-contributions/goal-contribution-dialog';
import type { FixedGoal, GoalContributionFormData } from '@/features/contributions/types';
import { getMessages, I18nProvider, type Locale } from '@/features/i18n';
import { LeaveGuardProvider } from '@/providers/leave-guard-provider';
import { dialog, GOAL_RUN, opener, submitButton, TODAY } from './contribution-form-harness';

export const GOAL: FixedGoal = { id: GOAL_RUN, name: 'Run', projectName: 'Health Plan' };
export const GOAL_FORM: GoalContributionFormData = { today: TODAY, goal: GOAL };

type PageProps = { form: GoalContributionFormData | null; hasTrigger: boolean };

function Page({ form, hasTrigger }: PageProps) {
  return (
    <GoalAddContribution>
      <main>
        <h1 tabIndex={-1}>Goal Details</h1>
        {hasTrigger ? <AddContributionTrigger variant="outline" /> : null}
        <a href="#top">Outside link</a>
        <GoalContributionDialog form={form} />
      </main>
    </GoalAddContribution>
  );
}

/** The real owner, trigger, dialog and leave guard of Goal Details; the spec fakes `fetch` and the router. */
export function renderGoalContribution({
  locale = 'en',
  form = GOAL_FORM,
  hasTrigger = true,
}: { locale?: Locale; form?: GoalContributionFormData | null; hasTrigger?: boolean } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, 'invalidateQueries');
  const ui = (props: PageProps) => (
    <I18nProvider locale={locale} messages={getMessages(locale)}>
      <LeaveGuardProvider>
        <QueryClientProvider client={client}>
          <Page {...props} />
        </QueryClientProvider>
      </LeaveGuardProvider>
    </I18nProvider>
  );
  const view = render(ui({ form, hasTrigger }));
  return {
    user: userEvent.setup({ pointerEventsCheck: 0 }),
    invalidate,
    /** The server re-read: new form data and, optionally, a page whose trigger is gone. */
    reread: (next: GoalContributionFormData | null, nextHasTrigger = hasTrigger) =>
      view.rerender(ui({ form: next, hasTrigger: nextHasTrigger })),
  };
}
export type GoalHarness = ReturnType<typeof renderGoalContribution>;

/** The fixed Goal: a labelled group with the Goal name, not a form control. */
export const fixedGoalBox = (locale: Locale = 'en') =>
  screen.getByRole('group', { name: locale === 'en' ? 'Goal' : 'Ціль' });
/** The Goal's Project: its own labelled read-only group above the Goal group (US-04-24-web). */
export const fixedProjectBox = (locale: Locale = 'en') =>
  screen.getByRole('group', { name: locale === 'en' ? 'Project' : 'Проєкт' });

export async function openDialog({ user }: Pick<GoalHarness, 'user'>, locale: Locale = 'en') {
  await user.click(opener(locale));
  return dialog(locale);
}
export async function submit({ user }: Pick<GoalHarness, 'user'>, locale: Locale = 'en') {
  await user.click(submitButton(locale));
}
