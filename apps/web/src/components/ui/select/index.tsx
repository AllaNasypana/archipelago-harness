'use client';

import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import type { ComponentProps } from 'react';
import { useSelect } from './use-select';
import { cn } from '@/lib/utils/cn';
import { filterOptions, isSearchable } from './select-search';
import { fieldSurface } from '@/components/ui/field-surface';
import { popoverItem, popoverSurface } from '@/components/ui/popover-surface';
import { SelectNoMatches } from './select-no-matches';
import { SelectSearchField } from './select-search-field';

export type SelectOption = { value: string; label: string };

type SelectProps = Omit<
  ComponentProps<'button'>,
  'value' | 'defaultValue' | 'onChange' | 'children'
> & {
  required?: boolean;
  options: SelectOption[];
  /** `''` = no choice, or the option whose value is `''`. */
  value: string;
  onValueChange: (value: string) => void;
  /** Shown muted when `value` is `''` and no option has value `''`, or when `value` has no option. */
  placeholder?: string;
  /** Placeholder and name of the search field of a long list. */
  searchPlaceholder?: string;
};

/** Radix shows its placeholder for `''`, so an option with value `''` ("All ...") travels under this. */
const EMPTY_OPTION = '__empty__';

/** A listbox on Radix: opens with Enter in every browser, shows the chosen label before hydration. */
export function Select({
  options,
  value,
  onValueChange,
  placeholder,
  searchPlaceholder,
  className,
  onKeyDown,
  ref,
  required,
  disabled,
  ...props
}: SelectProps) {
  const searchable = isSearchable(options);
  const {
    open,
    onOpenChange,
    query,
    dialogName,
    listboxId,
    triggerRef,
    searchRef,
    handleTriggerPointerDown,
    handleTriggerKeyDown,
    handleContentKeyDown,
    handleContentKeyDownCapture,
    handleContentFocus,
    handleCloseAutoFocus,
    handleQueryChange,
    handleSearchKeyDown,
    handleOptionKeyDown,
    handleOptionPointerLeave,
  } = useSelect(ref, { enabled: searchable, onChoose: chooseOption });
  const matches = filterOptions(options, query);
  const listed = new Set(matches.map((option) => option.value));
  const hasEmptyOption = options.some((option) => option.value === '');
  const toRadix = (optionValue: string) =>
    optionValue === '' && hasEmptyOption ? EMPTY_OPTION : optionValue;
  const chosen = options.find((option) => option.value === value);
  // A value with no option (a stale URL id) shows the placeholder, muted, not a blank trigger.
  const isUnknown = value !== '' && !chosen;

  function chooseOption(next: string) {
    if (next !== value) onValueChange(next);
  }

  return (
    <SelectPrimitive.Root
      open={open}
      onOpenChange={onOpenChange}
      value={toRadix(value)}
      onValueChange={(next) => onValueChange(next === EMPTY_OPTION ? '' : next)}
      required={required}
      disabled={disabled}
    >
      <SelectPrimitive.Trigger
        {...props}
        ref={triggerRef}
        aria-haspopup={searchable ? 'dialog' : undefined}
        onPointerDown={handleTriggerPointerDown}
        className={cn(
          fieldSurface,
          'relative h-10 cursor-pointer pr-9 text-left data-[placeholder]:text-muted-foreground',
          className,
        )}
        {...(isUnknown && placeholder && { 'data-placeholder': '' })}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          handleTriggerKeyDown(event);
        }}
      >
        {/* Radix drops `className` on `Value`, so the wrapper truncates. */}
        <span className="block truncate">
          <SelectPrimitive.Value placeholder={placeholder}>
            {isUnknown ? placeholder : chosen?.label}
          </SelectPrimitive.Value>
        </span>
        <ChevronDown aria-hidden="true" className="field-icon right-3" />
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal>
        <SelectPrimitive.Content
          position="popper"
          side="bottom"
          align="start"
          sideOffset={4}
          collisionPadding={8}
          onCloseAutoFocus={handleCloseAutoFocus}
          onKeyDown={handleContentKeyDown}
          onKeyDownCapture={handleContentKeyDownCapture}
          {...(searchable && { role: 'dialog', 'aria-label': dialogName })}
          onFocus={searchable ? handleContentFocus : undefined}
          className={cn(
            popoverSurface,
            'flex flex-col p-2',
            searchable
              ? 'w-[min(clamp(20rem,var(--radix-select-trigger-width),25rem),var(--radix-popper-available-width))] max-h-[min(20rem,var(--radix-select-content-available-height))]'
              : 'max-h-[min(18rem,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[var(--radix-popper-available-width)]',
          )}
        >
          {searchable && (
            <SelectSearchField
              ref={searchRef}
              value={query}
              onChange={handleQueryChange}
              onKeyDown={(event) => handleSearchKeyDown(event, matches[0]?.value)}
              controls={listboxId}
              placeholder={searchPlaceholder}
            />
          )}
          {searchable && matches.length === 0 && <SelectNoMatches />}
          <SelectPrimitive.Viewport
            id={listboxId}
            {...(searchable && { role: 'listbox' })}
            data-radix-select-viewport={undefined}
            className="-m-1 min-h-0 flex-1 overflow-y-auto p-1"
          >
            {options.map((option) => (
              <SelectPrimitive.Item
                key={option.value}
                value={toRadix(option.value)}
                aria-selected={option.value === value}
                hidden={!listed.has(option.value)}
                disabled={!listed.has(option.value)}
                onKeyDown={
                  searchable
                    ? (event) => handleOptionKeyDown(event, option.value === matches[0]?.value)
                    : undefined
                }
                onPointerLeave={searchable ? handleOptionPointerLeave : undefined}
                className={cn(
                  popoverItem,
                  'items-start justify-between px-3 py-2',
                  option.value === value &&
                    'data-[state=checked]:bg-primary-soft data-[state=checked]:data-[highlighted]:bg-primary-soft',
                )}
              >
                <SelectPrimitive.ItemText>
                  <span className="wrap-anywhere">{option.label}</span>
                </SelectPrimitive.ItemText>
                <SelectPrimitive.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
                </SelectPrimitive.ItemIndicator>
              </SelectPrimitive.Item>
            ))}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
