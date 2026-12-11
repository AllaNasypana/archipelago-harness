'use client';

import { ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useI18n } from '../../hooks/use-i18n';
import { useLocaleToggle } from '../../hooks/use-locale-toggle';

/** The languages below 360 px: a menu button named "Language: EN". */
export function LocaleMenu() {
  const { locale } = useI18n();
  const { activeLabel, menuName, options, handleSelect, focusRef } = useLocaleToggle('menu');

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={focusRef} type="button" variant="ghost" size="sm" aria-label={menuName}>
          {activeLabel}
          <ChevronDown aria-hidden="true" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-32">
        <DropdownMenuRadioGroup value={locale}>
          {options.map((option) => (
            <DropdownMenuRadioItem
              key={option.locale}
              value={option.locale}
              lang={option.locale}
              onChoose={() => handleSelect(option.locale)}
            >
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
