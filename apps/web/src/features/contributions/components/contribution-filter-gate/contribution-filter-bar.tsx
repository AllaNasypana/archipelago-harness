'use client';

import { X } from 'lucide-react';
import { ClearFiltersLink } from '@/components/ui/clear-filters-link';
import { DatePicker } from '@/components/ui/date-picker';
import { fieldLabelId } from '@/components/ui/field-label-id';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { useI18n } from '@/features/i18n';
import type { Today } from '@/lib/api/get-today';
import { useContributionFilters } from '../../hooks/use-contribution-filters';
import type { FilterGoal, FilterProject } from '../../types';
import { ContributionFilterGrid } from '../contribution-filter-grid';

type ContributionFilterBarProps = {
  week: Today;
  projects: FilterProject[];
  goals: FilterGoal[];
};

const LABEL = 'text-xs text-muted-foreground';

/** From, To, Project and Goal of the Contributions List and Clear filters; every change is a navigation. */
export function ContributionFilterBar({ week, projects, goals }: ContributionFilterBarProps) {
  const { messages } = useI18n();
  const { filters: text } = messages.contributions.list;
  const {
    ids,
    filters,
    shown,
    rangeError,
    isPending,
    rootRef,
    clearHref,
    projectOptions,
    goalOptions,
    handleDatePick,
    handleSelect,
  } = useContributionFilters({ week, projects, goals });
  const dateProps = {
    today: week.today,
    max: week.today,
    'aria-invalid': rangeError || undefined,
    'aria-describedby': rangeError ? ids.error : undefined,
  };

  return (
    <div ref={rootRef} aria-busy={isPending || undefined} className="flex flex-col gap-2">
      <ContributionFilterGrid
        from={
          <>
            <Label id={fieldLabelId(ids.from)} htmlFor={ids.from} className={LABEL}>
              {text.from}
            </Label>
            <DatePicker
              {...dateProps}
              id={ids.from}
              data-filter="from"
              value={shown.from}
              onValueChange={(value) => handleDatePick('from', value)}
            />
          </>
        }
        to={
          <>
            <Label id={fieldLabelId(ids.to)} htmlFor={ids.to} className={LABEL}>
              {text.to}
            </Label>
            <DatePicker
              {...dateProps}
              id={ids.to}
              data-filter="to"
              align="end"
              value={shown.to}
              onValueChange={(value) => handleDatePick('to', value)}
            />
          </>
        }
        project={
          <>
            <Label id={fieldLabelId(ids.projectId)} htmlFor={ids.projectId} className={LABEL}>
              {text.project}
            </Label>
            <Select
              id={ids.projectId}
              data-filter="projectId"
              options={projectOptions}
              placeholder={text.unknownProject}
              value={filters.projectId ?? ''}
              onValueChange={(value) => handleSelect('projectId', value)}
            />
          </>
        }
        goal={
          <>
            <Label id={fieldLabelId(ids.goalId)} htmlFor={ids.goalId} className={LABEL}>
              {text.goal}
            </Label>
            <Select
              id={ids.goalId}
              data-filter="goalId"
              options={goalOptions}
              placeholder={text.unknownGoal}
              value={filters.goalId ?? ''}
              onValueChange={(value) => handleSelect('goalId', value)}
            />
          </>
        }
        clear={
          clearHref ? (
            <ClearFiltersLink
              href={clearHref}
              variant="ghost"
              className="px-3 text-muted-foreground"
              focusControl="from"
            >
              <X aria-hidden="true" className="size-4" />
              {text.clear}
            </ClearFiltersLink>
          ) : undefined
        }
      />
      {rangeError ? (
        <p id={ids.error} role="alert" className="text-sm text-destructive">
          {messages.errors.date_range_order}
        </p>
      ) : null}
    </div>
  );
}
