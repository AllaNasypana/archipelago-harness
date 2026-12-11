'use client';

import { Search } from 'lucide-react';
import type { ChangeEventHandler, KeyboardEventHandler, Ref } from 'react';
import { useI18n } from '@/features/i18n';
import { cn } from '@/lib/utils/cn';
import { fieldSurface } from '@/components/ui/field-surface';

type SelectSearchFieldProps = {
  ref: Ref<HTMLInputElement>;
  value: string;
  onChange: ChangeEventHandler<HTMLInputElement>;
  onKeyDown: KeyboardEventHandler<HTMLInputElement>;
  /** The id of the listbox the field filters. */
  controls: string;
  /** Placeholder and accessible name; defaults to the generic "Search". */
  placeholder?: string;
};

/** The search field on top of a long select list. */
export function SelectSearchField({
  ref,
  value,
  onChange,
  onKeyDown,
  controls,
  placeholder,
}: SelectSearchFieldProps) {
  const { messages } = useI18n();
  const label = placeholder ?? messages.fields.selectSearch;

  return (
    <div className="relative mb-2">
      <Search aria-hidden="true" className="field-icon left-3" />
      <input
        ref={ref}
        type="text"
        value={value}
        onChange={onChange}
        onKeyDown={onKeyDown}
        aria-label={label}
        aria-controls={controls}
        placeholder={label}
        autoComplete="off"
        // `field-focus` resets the left padding on focus; this keeps the text clear of the icon.
        className={cn(fieldSurface, 'h-10 pl-9 focus-visible:pl-[calc(2.25rem-1px)]')}
      />
    </div>
  );
}
