'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useId, useState, useTransition } from 'react';
import { useI18n } from '@/features/i18n';
import { useFilterFocus } from '@/hooks/use-filter-focus';
import { markFilterFocus } from '@/lib/utils/pending-filter-focus';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import type { Today } from '@/lib/api/get-today';
import { contributionFiltersSchema } from '../schemas/contribution-filters-schema';
import type {
  ContributionDateField,
  ContributionFilters,
  ContributionDateDraft,
  FilterGoal,
  FilterProject,
} from '../types';
import {
  contributionListHref,
  filtersAfterDatePick,
  filtersAfterProjectChoice,
  hasContributionFilters,
  shownDates,
} from '../utils/contribution-filters';
import { isDateRangeOrdered } from '../utils/is-date-range-ordered';
import { toGoalIdsOfProject, toGoalOptions, toProjectOptions } from '../utils/to-filter-options';

/**
 * The control ids, the URL filters, what the date fields show, the rejected-date draft (C2: only
 * for the search it was made on), the option lists and the handlers; every change is one navigation.
 */
export function useContributionFilters({
  week,
  projects,
  goals,
}: {
  week: Today;
  projects: FilterProject[];
  goals: FilterGoal[];
}) {
  const { locale, messages } = useI18n();
  const { filters: text } = messages.contributions.list;
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState<ContributionDateDraft | null>(null);
  const baseId = useId();
  const ids = {
    from: `${baseId}-from`,
    to: `${baseId}-to`,
    projectId: `${baseId}-project`,
    goalId: `${baseId}-goal`,
    error: `${baseId}-error`,
  };

  const params = useSearchParams();
  const search = params.toString();
  const filters = contributionFiltersSchema.parse(searchParamsRecord(params));
  const href = contributionListHref(locale, filters);
  const rootRef = useFilterFocus(href);

  const activeDraft = draft?.search === search ? draft : null;
  if (draft && !activeDraft) setDraft(null);

  const urlShown = shownDates(filters, week);
  const shown = activeDraft ? { ...urlShown, [activeDraft.field]: activeDraft.value } : urlShown;

  function navigate(next: ContributionFilters, focusControl?: string) {
    const nextHref = contributionListHref(locale, next);
    if (focusControl) markFilterFocus({ control: focusControl, href: nextHref });
    startTransition(() => router.push(nextHref, { scroll: false }));
  }

  function handleDatePick(field: ContributionDateField, value: string) {
    const result = filtersAfterDatePick(filters, week, field, value);
    if (!result.ok) {
      setDraft({ search, field, value });
      return;
    }
    setDraft(null);
    navigate(result.filters);
  }

  function handleSelect(name: 'projectId' | 'goalId', value: string) {
    const next =
      name === 'projectId'
        ? filtersAfterProjectChoice(filters, value, toGoalIdsOfProject(goals, value))
        : { ...filters, goalId: value || undefined };
    navigate(next, name);
  }

  return {
    ids,
    filters,
    shown,
    rangeError: activeDraft !== null || !isDateRangeOrdered(filters),
    isPending,
    rootRef,
    clearHref: hasContributionFilters(filters) ? contributionListHref(locale, {}) : null,
    projectOptions: toProjectOptions(projects, {
      all: text.allProjects,
      archived: text.projectArchived,
    }),
    goalOptions: toGoalOptions(goals, filters, { all: text.allGoals, archived: text.goalArchived }),
    handleDatePick,
    handleSelect,
  };
}
