'use client';

import { closestCenter, DndContext } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Check, Lightbulb, RefreshCw, Save } from 'lucide-react';
import { Banner } from '@/components/ui/banner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { formatInteger, formatMessage, useI18n } from '@/features/i18n';
import { handleFormEnterKeyDown } from '@/lib/utils/form-enter-keydown';
import { useId } from 'react';
import { WEEK_TAB_TITLE_ID } from '../../constants';
import { usePlanForm } from '../../hooks/use-plan-form';
import type { PlanFormProps } from '../../types';
import { PlanFormHint } from './plan-form-hint';
import { PlanFormRow } from './plan-form-row';
import { PlanReorderLine } from './plan-reorder-line';
import { PlanStatusLine } from './plan-status-line';
import { PlanTotal } from './plan-total';

/** No announcement and no instructions from the library: only `PlanReorderLine` speaks. */
const SILENT = {
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
  screenReaderInstructions: { draggable: '' },
};

/**
 * The library's hidden text and empty live region would sit inside the form. They go to `body`,
 * which only exists in the browser; they draw after mount, so the server markup is the same.
 */
const ANNOUNCER_HOME = {
  ...SILENT,
  container: typeof document === 'undefined' ? undefined : document.body,
};

/** The draft of a first weekly plan; the page that places it owns its surface and what follows. */
export function PlanForm(props: PlanFormProps) {
  const { locale, messages } = useI18n();
  const text = messages.focus.plan.form;
  const editText = messages.focus.plan.editForm;
  const { edit, backAction, submitLabel, noGoalsLeftHint, titleId } = props;
  const {
    rows,
    options,
    isAtMax,
    isSaving,
    allocation,
    planChange,
    isStale,
    isSaveDisabled,
    triggerRef,
    cancelRef,
    saveRef,
    add,
    remove,
    handleTriggerFocus,
    change,
    fieldRef,
    onSubmit,
    handleCancel,
    handleReload,
    expectedOf,
    shownRows,
    pickedId,
    line,
    sensors,
    handleDragStart,
    handleDragEnd,
    handleFocusIn,
    handlePress,
    handleFor,
    registerHandle,
    helpId,
    nameOf,
  } = usePlanForm(props);
  const selectId = useId();
  const dndId = useId();
  const hint = isAtMax
    ? text.maxGoals
    : options.length === 0
      ? (noGoalsLeftHint ?? text.noGoalsLeft)
      : null;

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      onKeyDown={handleFormEnterKeyDown}
      onFocus={handleFocusIn}
      onPointerDown={handlePress}
      className="flex flex-col gap-5"
    >
      {rows.length > 0 ? (
        <>
          <DndContext
            id={dndId}
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            accessibility={ANNOUNCER_HOME}
          >
            <SortableContext
              items={shownRows.map((row) => row.goalId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="card data-table-card">
                {/* Below 400 px a row stacks (design README → Plan form), so the table parts leave
                    their table display there; the roles keep the table semantics in Safari. */}
                <table
                  role="table"
                  className="data-table max-[400px]:block"
                  aria-labelledby={titleId ?? WEEK_TAB_TITLE_ID}
                >
                  <thead role="rowgroup" className="max-[400px]:sr-only">
                    <tr role="row" className="data-table-head">
                      <th role="columnheader" scope="col" className="w-11 pl-2">
                        <span className="sr-only">{text.order}</span>
                      </th>
                      <th role="columnheader" scope="col" className="px-2 text-left sm:px-4">
                        {messages.focus.plan.columns.goal}
                      </th>
                      <th
                        role="columnheader"
                        scope="col"
                        className="hidden w-28 px-2 text-left sm:table-cell sm:px-4"
                      >
                        {text.expected}
                      </th>
                      <th
                        role="columnheader"
                        scope="col"
                        className="px-2 text-left sm:w-24 sm:px-4"
                      >
                        {text.planned}
                      </th>
                      <th role="columnheader" scope="col" className="w-11 px-2 sm:px-4">
                        <span className="sr-only">{text.actions}</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody role="rowgroup" className="max-[400px]:block">
                    {shownRows.map((row) => (
                      <PlanFormRow
                        key={row.goalId}
                        row={row}
                        expected={expectedOf(row.goalId)}
                        onChange={change}
                        onRemove={remove}
                        fieldRef={fieldRef(row.goalId)}
                        isPickedUp={pickedId === row.goalId}
                        isSaving={isSaving}
                        isEdit={edit !== undefined}
                        isLocked={isStale}
                        rowCount={rows.length}
                        helpId={helpId}
                        handlerProps={handleFor(row.goalId)}
                        registerHandle={registerHandle(row.goalId)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </SortableContext>
          </DndContext>
          <p id={helpId} className="sr-only">
            {text.reorderHelp}
          </p>
          <PlanReorderLine line={line} count={rows.length} nameOf={nameOf} />
        </>
      ) : null}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        {hint ? (
          <PlanFormHint>{hint}</PlanFormHint>
        ) : (
          <div className="flex w-full flex-col gap-1.5 sm:max-w-sm">
            <Label htmlFor={selectId}>{text.addGoal}</Label>
            <Select
              id={selectId}
              ref={triggerRef}
              options={options}
              value=""
              onValueChange={add}
              onFocus={handleTriggerFocus}
              disabled={isStale || isSaving}
              placeholder={text.addGoalPlaceholder}
            />
            <PlanFormHint>
              {formatMessage(text.addGoalHint, { count: formatInteger(locale, rows.length) })}
            </PlanFormHint>
          </div>
        )}
        {rows.length > 0 ? (
          <PlanTotal total={allocation.total} isOver={allocation.status.kind === 'over'} />
        ) : null}
      </div>
      <PlanStatusLine status={allocation.status} isEdit={edit !== undefined} />
      {rows.length > 0 ? <PlanFormHint icon={Lightbulb}>{text.expectedHint}</PlanFormHint> : null}
      {edit && isStale ? (
        <Banner
          tone="warning"
          title={editText.conflict}
          action={
            <Button
              type="button"
              variant="outline"
              size="sm"
              isLoading={edit.isRereading}
              onClick={handleReload}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              {editText.reload}
            </Button>
          }
        />
      ) : null}
      <div className="form-actions">
        {planChange && planChange !== 'substantive' ? (
          <PlanFormHint>
            {planChange === 'unchanged' ? editText.unchanged : editText.orderOnly}
          </PlanFormHint>
        ) : null}
        {backAction ?? (
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            keepFocus
            disabled={isSaving}
            onClick={handleCancel}
          >
            {text.cancel}
          </Button>
        )}
        <Button
          ref={saveRef}
          type="submit"
          keepFocus
          isLoading={isSaving}
          disabled={isSaveDisabled}
        >
          {edit ? (
            <Save aria-hidden="true" className="size-4" />
          ) : (
            <Check aria-hidden="true" className="size-4" />
          )}
          {submitLabel ?? (edit ? editText.save : text.confirm)}
        </Button>
      </div>
    </form>
  );
}
