import { CalendarClock } from 'lucide-react';
import { StateBlock } from '@/components/ui/state-block';
import { formatPlural, getMessages } from '@/features/i18n';
import { buttonVariants } from '@/styles/button-variants';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import type { WeekGateProps } from '../../types';
import { readWeekQuery } from '../../utils/read-week-query';
import { requireCarryForward } from '../../utils/require-carry-forward';
import { requireWeekView } from '../../utils/require-week-view';
import { requireEligibleGoals } from '../../utils/require-eligible-goals';
import { requirePlanHistory } from '../../utils/require-plan-history';
import { requireWeekAttention } from '../../utils/require-week-attention';
import { requireWeeklyPlan } from '../../utils/require-weekly-plan';
import { weekBadgeKind } from '../../utils/week-badge-kind';
import { weeklyFocusHref } from '../../utils/weekly-focus-href';
import { WeekLoadError } from '../week-load-error';
import { WeekMarkedLink } from '../week-marked-link';
import { ComparisonBody } from './comparison-body';
import { HistoryBody } from './history-body';
import { PlanVersionBadges } from './plan-version-badges';
import { WeekTabHeading } from './week-tab-heading';
import { WeeklyPlanCreate } from './weekly-plan-create';
import { WeeklyPlanEdit } from './weekly-plan-edit';
import { WeeklyPlanEmpty } from './weekly-plan-empty';
import { WeeklyPlanView } from './weekly-plan-view';

/** The card of the selected tab: its heading, the beyond block on Plan, or the Load error. */
export async function WeekTabGate(props: WeekGateProps) {
  const { locale, week, tab } = await readWeekQuery(props);
  const view = await requireWeekView(locale, week, tab);
  const messages = getMessages(locale).focus;
  const text = messages.page;
  const isBeyond = view !== null && tab === 'plan' && weekBadgeKind(view) === 'beyond';
  const readsPlan = view !== null && tab === 'plan' && !isBeyond;
  const read = readsPlan ? await requireWeeklyPlan(locale, view.weekStart) : null;
  const plan = read?.plan ?? null;
  const canPlan = view !== null && view.plannable && !view.finalized;
  const isCreate = read !== null && !read.plan && canPlan;
  const isEdit = plan !== null && canPlan;
  const history =
    view !== null && tab === 'history' ? await requirePlanHistory(locale, view.weekStart) : null;
  const attention =
    view !== null && tab === 'comparison'
      ? await requireWeekAttention(locale, view.weekStart)
      : null;
  const eligibleGoals = isCreate || isEdit ? await requireEligibleGoals(locale) : null;
  const carry = isCreate ? await requireCarryForward(locale, view.weekStart) : null;
  const title = text.sections[tab];

  return (
    <section aria-labelledby={WEEK_TAB_TITLE_ID} className="card section-card">
      {isCreate && eligibleGoals ? (
        <WeeklyPlanCreate
          key={view.weekStart}
          title={title}
          week={view.weekStart}
          eligibleGoals={eligibleGoals}
          carry={carry}
        />
      ) : isEdit && read ? (
        <WeeklyPlanEdit
          title={title}
          key={view.weekStart}
          week={view.weekStart}
          plan={plan}
          eligibleGoals={eligibleGoals}
          badges={
            <PlanVersionBadges
              version={plan.version}
              needsReview={plan.needsReview}
              locale={locale}
            />
          }
          view={<WeeklyPlanView read={read} locale={locale} />}
        />
      ) : view && attention ? (
        <ComparisonBody locale={locale} view={view} attention={attention} title={title} />
      ) : (
        <WeekTabHeading
          title={title}
          count={
            history?.items.length ? (
              <p className="numeric text-sm text-muted-foreground">
                {formatPlural(locale, messages.history.count, history.items.length)}
              </p>
            ) : undefined
          }
          badges={
            plan && !isEdit ? (
              <PlanVersionBadges
                version={plan.version}
                needsReview={plan.needsReview}
                locale={locale}
              />
            ) : null
          }
        />
      )}
      {view === null ||
      (readsPlan && read === null) ||
      (tab === 'history' && history === null) ||
      (tab === 'comparison' && attention === null) ||
      (isCreate && eligibleGoals === null) ? (
        <WeekLoadError />
      ) : null}
      {view && history ? <HistoryBody locale={locale} view={view} history={history} /> : null}
      {read?.plan && !isEdit ? <WeeklyPlanView read={read} locale={locale} /> : null}
      {read && !read.plan && !canPlan ? <WeeklyPlanEmpty locale={locale} /> : null}
      {isBeyond ? (
        <StateBlock
          inline
          icon={CalendarClock}
          tone="bg-muted text-muted-foreground"
          title={text.beyond.title}
          text={text.beyond.text}
          action={
            <WeekMarkedLink
              href={weeklyFocusHref(locale, { week: view.currentWeekStart, tab })}
              mark="current"
              className={buttonVariants({ variant: 'outline' })}
            >
              {text.currentWeekLink}
            </WeekMarkedLink>
          }
        />
      ) : null}
    </section>
  );
}
