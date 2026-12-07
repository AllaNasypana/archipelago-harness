'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useEffect, useId, useRef } from 'react';
import { useI18n } from '@/features/i18n';
import { searchParamsRecord } from '@/lib/utils/search-params-record';
import { GOAL_VIEWS } from '../constants';
import { goalListFilterSchema } from '../schemas/goal-list-filter-schema';
import type { GoalFilterControl, ProjectFilterOption } from '../types';
import { goalListHref, hasGoalFilters } from '../utils/goal-list-href';
import { normalizeGoalFilters } from '../utils/normalize-goal-filters';
import { markGoalFilterFocus, takeGoalFilterFocus } from '../utils/pending-goal-filter-focus';

/**
 * The filters of the URL (parsed like the list gate), the view pills, the select handlers and the
 * focus that stays on the control used after the navigation.
 */
export function useGoalFilters(projects: ProjectFilterOption[]) {
  const { locale } = useI18n();
  const router = useRouter();
  const baseId = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);

  const filters = normalizeGoalFilters(
    goalListFilterSchema.parse(searchParamsRecord(useSearchParams())),
    projects,
  );
  const href = goalListHref(locale, filters);
  const pills = GOAL_VIEWS.map((value) => {
    const view = { ...filters, view: value };
    return { value, href: goalListHref(locale, view), selected: value === filters.view };
  });
  const ids = {
    status: `${baseId}-status`,
    projectId: `${baseId}-project`,
    priority: `${baseId}-priority`,
  };

  useEffect(() => {
    const control = takeGoalFilterFocus(href);
    if (!control) return;
    const selector =
      control === 'view' ? '[data-filter="view"][aria-current]' : `[data-filter="${control}"]`;
    rootRef.current?.querySelector<HTMLElement>(selector)?.focus();
  }, [href]);

  function handleSelect(name: Exclude<GoalFilterControl, 'view'>, value: string) {
    const next = goalListFilterSchema.parse({
      ...filters,
      [name]: value === '' ? undefined : value,
    });
    const nextHref = goalListHref(locale, next);
    markGoalFilterFocus({ control: name, href: nextHref });
    startTransition(() => router.push(nextHref, { scroll: false }));
  }

  function handlePillNavigate(pillHref: string) {
    if (pillHref !== href) markGoalFilterFocus({ control: 'view', href: pillHref });
  }

  return {
    filters,
    pills,
    ids,
    rootRef,
    clearHref: hasGoalFilters(filters) ? goalListHref(locale, { view: 'active' }) : null,
    handleSelect,
    handlePillNavigate,
  };
}
